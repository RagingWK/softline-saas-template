import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const requiredFiles = [
  "src/lib/softline-integration/runtime.ts",
  "src/lib/softline-integration/adapter.ts",
  "src/lib/softline-integration/handlers.ts",
  "src/lib/softline-integration/guard.ts",
  "src/app/api/central/health/route.ts",
  "src/app/api/central/provision/route.ts",
  "src/app/api/central/subscription-status/route.ts",
  "src/app/api/central/sso/route.ts",
  "tests/softline-integration.contract.test.ts",
  "docs/SOFTLINE-INTEGRATION.md",
  ".env.softline.example",
  "softline.config.json",
];

async function exists(filePath) {
  try { await stat(filePath); return true; } catch { return false; }
}

async function sourceUsesGuard(directory) {
  const entries = await readdir(directory, { withFileTypes: true }).catch(() => []);
  for (const entry of entries) {
    const absolute = path.join(directory, entry.name);
    if (entry.isDirectory() && await sourceUsesGuard(absolute)) return true;
    if (entry.isFile() && /\.(?:ts|tsx)$/.test(entry.name) && entry.name !== "guard.ts") {
      const source = await readFile(absolute, "utf8").catch(() => "");
      if (source.includes("requireSoftlineSession")) return true;
    }
  }
  return false;
}

export async function inspectSoftlineIntegration(targetPath) {
  const target = path.resolve(targetPath);
  const checks = [];
  for (const relative of requiredFiles) {
    checks.push({ key: `file:${relative}`, ok: await exists(path.join(target, relative)), detail: relative });
  }
  let config = null;
  try { config = JSON.parse(await readFile(path.join(target, "softline.config.json"), "utf8")); } catch { /* check abaixo */ }
  checks.push({ key: "config:version", ok: config?.contractVersion === 2, detail: "contractVersion deve ser 2" });
  checks.push({ key: "config:slug", ok: /^[a-z0-9][a-z0-9-]{1,63}$/.test(config?.productSlug || ""), detail: "slug tecnico estavel" });
  checks.push({ key: "config:url", ok: Boolean(config?.appUrl && (() => { try { return new URL(config.appUrl).protocol === "https:" || new URL(config.appUrl).hostname === "localhost"; } catch { return false; } })()), detail: "dominio HTTPS" });

  const adapterPath = path.join(target, "src/lib/softline-integration/adapter.ts");
  const adapter = await readFile(adapterPath, "utf8").catch(() => "");
  const templateMode = config?.productSlug === "produto-core";
  checks.push({
    key: "adapter:implemented",
    ok: templateMode || !adapter.includes("Implemente provisionamento idempotente"),
    detail: templateMode ? "placeholder permitido somente no repositorio template" : "adapter.ts precisa usar o banco real do SaaS",
  });
  const sourceFiles = await Promise.all(requiredFiles.filter((file) => file.endsWith(".ts")).map((file) => readFile(path.join(target, file), "utf8").catch(() => "")));
  checks.push({ key: "security:no-public-secret", ok: !sourceFiles.some((source) => /NEXT_PUBLIC_.*(?:SECRET|TOKEN|KEY)/i.test(source)), detail: "nenhum segredo NEXT_PUBLIC" });
  checks.push({ key: "security:session-guard", ok: await sourceUsesGuard(path.join(target, "src")), detail: "ao menos uma entrada privada usa o guard server-side" });

  const packageJson = JSON.parse(await readFile(path.join(target, "package.json"), "utf8").catch(() => "{}"));
  const nextVersion = packageJson.dependencies?.next || packageJson.devDependencies?.next || "";
  checks.push({ key: "stack:next", ok: /(?:\^|~|>=)?(?:1[6-9]|[2-9]\d)\./.test(nextVersion), detail: "Next.js 16 ou superior" });
  return { ok: checks.every((check) => check.ok), product: config?.productSlug || null, contractVersion: config?.contractVersion || null, checks };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const result = await inspectSoftlineIntegration(process.argv[2] || ".");
  console.log(JSON.stringify(result, null, 2));
  if (!result.ok) process.exitCode = 1;
}
