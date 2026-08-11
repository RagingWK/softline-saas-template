import { execFile } from "node:child_process";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { afterEach, describe, expect, it } from "vitest";

const execute = promisify(execFile);
const temporaryDirectories: string[] = [];

afterEach(async () => {
  await Promise.all(temporaryDirectories.splice(0).map((directory) => rm(directory, { recursive: true, force: true })));
});

async function target() {
  const directory = await mkdtemp(path.join(tmpdir(), "softline-template-"));
  temporaryDirectories.push(directory);
  await writeFile(path.join(directory, "package.json"), JSON.stringify({ dependencies: { next: "^16.3.0" }, scripts: {} }), "utf8");
  return directory;
}

function argumentsFor(directory: string, extra: string[] = []) {
  return [
    "scripts/cli.mjs",
    "install",
    "--target", directory,
    "--slug", "crm-core",
    "--name", "Softline CRM",
    "--app-url", "https://crm.softlinesistemas.online",
    ...extra,
  ];
}

describe("instalador do template", () => {
  it("exibe ajuda pelo executavel empacotado", async () => {
    const result = await execute(process.execPath, ["scripts/cli.mjs", "help"], { cwd: process.cwd() });
    expect(result.stdout).toContain("Softline SaaS Template v2");
    expect(result.stdout).toContain("#v2.0.0");
  });

  it("instala contrato, configuracao e scripts sem segredo", async () => {
    const directory = await target();
    await execute(process.execPath, argumentsFor(directory), { cwd: process.cwd() });
    const config = JSON.parse(await readFile(path.join(directory, "softline.config.json"), "utf8"));
    const packageJson = JSON.parse(await readFile(path.join(directory, "package.json"), "utf8"));
    expect(config).toMatchObject({ contractVersion: 2, productSlug: "crm-core" });
    expect(packageJson.scripts["softline:doctor"]).toBe("node scripts/softline-doctor.mjs");
    expect(packageJson.dependencies["server-only"]).toBe("^0.0.1");
    expect(await readFile(path.join(directory, "src/lib/softline-integration/guard.ts"), "utf8")).toContain("requireSoftlineSession");
    expect(await readFile(path.join(directory, "docs/SOFTLINE-INTEGRATION.md"), "utf8")).toContain("Contrato v2");
    expect(await readFile(path.join(directory, ".env.softline.example"), "utf8")).not.toContain("s".repeat(32));
  });

  it("recusa colisao sem alterar e cria backup com force", async () => {
    const directory = await target();
    await mkdir(path.join(directory, "src/lib/softline-integration"), { recursive: true });
    const adapter = path.join(directory, "src/lib/softline-integration/adapter.ts");
    await writeFile(adapter, "conteudo-original", "utf8");
    await expect(execute(process.execPath, argumentsFor(directory), { cwd: process.cwd() })).rejects.toThrow(/interrompida/i);
    expect(await readFile(adapter, "utf8")).toBe("conteudo-original");
    await execute(process.execPath, argumentsFor(directory, ["--force"]), { cwd: process.cwd() });
    expect(await readFile(adapter, "utf8")).toContain("softlineAdapter");
    const backups = await readdir(path.join(directory, "softline-install-backup"));
    expect(backups).toHaveLength(1);
    expect(await readFile(path.join(directory, "softline-install-backup", backups[0], "src/lib/softline-integration/adapter.ts"), "utf8")).toBe("conteudo-original");
  });

  it("protege configuracao e scripts gerenciados em uma reinstalacao", async () => {
    const directory = await target();
    await writeFile(path.join(directory, "softline.config.json"), "configuracao-original", "utf8");
    await writeFile(path.join(directory, "package.json"), JSON.stringify({
      dependencies: { next: "^16.3.0" },
      scripts: { "softline:doctor": "comando-personalizado" },
    }), "utf8");
    await expect(execute(process.execPath, argumentsFor(directory), { cwd: process.cwd() })).rejects.toThrow(/softline\.config\.json/);
    expect(await readFile(path.join(directory, "softline.config.json"), "utf8")).toBe("configuracao-original");
  });
});
