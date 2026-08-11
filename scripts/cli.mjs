#!/usr/bin/env node

import { cp, mkdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const integrationPaths = [
  "src/lib/softline-integration",
  "src/app/api/central/health",
  "src/app/api/central/provision",
  "src/app/api/central/subscription-status",
  "src/app/api/central/sso",
  "scripts/verify-softline-contract.mjs",
  "scripts/softline-doctor.mjs",
  "tests/softline-integration.contract.test.ts",
  "docs/SOFTLINE-INTEGRATION.md",
];
const generatedPaths = ["softline.config.json", ".env.softline.example"];
const managedScripts = {
  "softline:doctor": "node scripts/softline-doctor.mjs",
  "softline:verify": "node scripts/verify-softline-contract.mjs",
};

function parseArguments(values) {
  const hasCommand = Boolean(values[0] && !values[0].startsWith("--"));
  const command = hasCommand ? values[0] : "help";
  const options = {};
  for (let index = hasCommand ? 1 : 0; index < values.length; index += 1) {
    const key = values[index];
    if (!key.startsWith("--")) throw new Error(`Argumento desconhecido: ${key}`);
    if (key === "--force") options.force = true;
    else {
      const value = values[index + 1];
      if (!value || value.startsWith("--")) throw new Error(`Informe um valor para ${key}.`);
      options[key.slice(2)] = value;
      index += 1;
    }
  }
  return { command, options };
}

function validatedConfig(options) {
  const productName = String(options.name || "").trim();
  const productSlug = String(options.slug || "").trim().toLowerCase();
  const appUrl = new URL(String(options["app-url"] || ""));
  const centralAppUrl = new URL(String(options["central-url"] || "https://softlinesistemas.online"));
  if (productName.length < 3 || productName.length > 100) throw new Error("Nome do produto deve ter de 3 a 100 caracteres.");
  if (!/^[a-z0-9][a-z0-9-]{1,63}$/.test(productSlug)) throw new Error("Slug deve ser ASCII minusculo, sem espacos e com hifens opcionais.");
  const local = ["localhost", "127.0.0.1"].includes(appUrl.hostname);
  if (appUrl.protocol !== "https:" && !(local && appUrl.protocol === "http:")) throw new Error("A URL do produto deve usar HTTPS, exceto localhost.");
  if (centralAppUrl.protocol !== "https:" && !["localhost", "127.0.0.1"].includes(centralAppUrl.hostname)) throw new Error("A URL da Central deve usar HTTPS.");
  return { contractVersion: 2, productName, productSlug, appUrl: appUrl.origin, centralAppUrl: centralAppUrl.origin };
}

async function exists(filePath) {
  try { await stat(filePath); return true; } catch { return false; }
}

async function writeConfiguration(target, config) {
  await mkdir(target, { recursive: true });
  await writeFile(path.join(target, "softline.config.json"), `${JSON.stringify(config, null, 2)}\n`, "utf8");
  const env = [
    `APP_URL=${config.appUrl}`,
    `CENTRAL_APP_URL=${config.centralAppUrl}`,
    `SOFTLINE_PRODUCT_SLUG=${config.productSlug}`,
    `SOFTLINE_SESSION_COOKIE=softline_${config.productSlug.replaceAll("-", "_")}_session`,
    "CENTRAL_PROVISIONING_SECRET=<segredo-exclusivo-com-32-ou-mais-caracteres>",
    "",
  ].join("\n");
  await writeFile(path.join(target, ".env.softline.example"), env, "utf8");
}

async function configure(target, options) {
  const config = validatedConfig(options);
  await writeConfiguration(target, config);
  return config;
}

async function readPackage(target) {
  const packagePath = path.join(target, "package.json");
  if (!(await exists(packagePath))) throw new Error("O destino precisa conter package.json.");
  try {
    return JSON.parse(await readFile(packagePath, "utf8"));
  } catch {
    throw new Error("O package.json do destino nao e um JSON valido.");
  }
}

function packageScriptCollisions(packageJson) {
  return Object.entries(managedScripts)
    .filter(([key, value]) => packageJson.scripts?.[key] && packageJson.scripts[key] !== value)
    .map(([key]) => `package.json#scripts.${key}`);
}

async function mergePackageScripts(target, packageJson) {
  packageJson.scripts = {
    ...(packageJson.scripts || {}),
    ...managedScripts,
  };
  packageJson.dependencies = { ...(packageJson.dependencies || {}) };
  packageJson.dependencies["server-only"] ||= "^0.0.1";
  const packagePath = path.join(target, "package.json");
  await writeFile(packagePath, `${JSON.stringify(packageJson, null, 2)}\n`, "utf8");
}

async function install(target, options) {
  const config = validatedConfig(options);
  const packageJson = await readPackage(target);
  const collisions = [];
  for (const relative of [...integrationPaths, ...generatedPaths]) {
    if (await exists(path.join(target, relative))) collisions.push(relative);
  }
  const scriptCollisions = packageScriptCollisions(packageJson);
  collisions.push(...scriptCollisions);
  if (collisions.length && !options.force) {
    throw new Error(`Instalacao interrompida sem alterar arquivos. Ja existem: ${collisions.join(", ")}. Use --force somente depois de revisar.`);
  }
  if (collisions.length) {
    const backup = path.join(target, "softline-install-backup", new Date().toISOString().replace(/[:.]/g, "-"));
    const filesToBackup = collisions.filter((relative) => !relative.includes("#"));
    if (scriptCollisions.length) filesToBackup.push("package.json");
    for (const relative of [...new Set(filesToBackup)]) {
      await mkdir(path.dirname(path.join(backup, relative)), { recursive: true });
      await cp(path.join(target, relative), path.join(backup, relative), { recursive: true });
    }
  }
  for (const relative of integrationPaths) {
    const destination = path.join(target, relative);
    await mkdir(path.dirname(destination), { recursive: true });
    await cp(path.join(root, relative), destination, { recursive: true, force: true });
  }
  await writeConfiguration(target, config);
  await mergePackageScripts(target, packageJson);
  return config;
}

function help() {
  return `Softline SaaS Template v2\n\nNovo projeto:\n  npm run softline:configure -- --slug produto-core --name "Softline Produto" --app-url https://produto.softlinesistemas.online\n\nProjeto existente:\n  npx --yes github:RagingWK/softline-saas-template#v2.0.1 install --target . --slug produto-core --name "Softline Produto" --app-url https://produto.softlinesistemas.online\n\nComandos: configure, install e doctor. O instalador nunca sobrescreve sem --force e cria backup antes da sobrescrita.`;
}

try {
  const { command, options } = parseArguments(process.argv.slice(2));
  const target = path.resolve(String(options.target || "."));
  if (command === "configure") {
    const config = await configure(target, options);
    console.log(JSON.stringify({ ok: true, action: "configured", target, product: config.productSlug }));
  } else if (command === "install") {
    const config = await install(target, options);
    console.log(JSON.stringify({ ok: true, action: "installed", target, product: config.productSlug }));
  } else if (command === "doctor") {
    const doctor = await import("./softline-doctor.mjs");
    const result = await doctor.inspectSoftlineIntegration(target);
    console.log(JSON.stringify(result, null, 2));
    if (!result.ok) process.exitCode = 1;
  } else {
    console.log(help());
  }
} catch (error) {
  console.error(error instanceof Error ? error.message : "Falha no instalador Softline.");
  process.exitCode = 1;
}
