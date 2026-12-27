import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";

function loadEnvLocal() {
  const p = path.resolve(process.cwd(), ".env.local");
  if (!fs.existsSync(p)) return;
  for (const line of fs.readFileSync(p, "utf8").split(/\r?\n/)) {
    const t = line.trim();
    if (!t || t.startsWith("#")) continue;
    const eq = t.indexOf("=");
    if (eq === -1) continue;
    const k = t.slice(0, eq).trim();
    const v = t.slice(eq + 1).trim().replace(/^"(.*)"$/, "$1");
    if (!process.env[k]) process.env[k] = v;
  }
}

function stamp() {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}-${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;
}

async function main() {
  loadEnvLocal();
  const dbUrl = process.env.DATABASE_URL;
  if (!dbUrl) throw new Error("DATABASE_URL is not set");

  const outDir = path.resolve(process.cwd(), "backups");
  fs.mkdirSync(outDir, { recursive: true });
  const outFile = path.join(outDir, `tewu-db-backup-${stamp()}.sql`);

  // Requires pg_dump installed and available on PATH.
  execFileSync("pg_dump", ["--dbname", dbUrl, "--no-owner", "--no-privileges", "--format=plain", "--file", outFile], {
    stdio: "inherit",
  });

  const size = fs.statSync(outFile).size;
  console.log(`Backup created: ${outFile} (${size} bytes)`);
}

main().catch((e) => {
  console.error("Backup failed:", e instanceof Error ? e.message : e);
  process.exit(1);
});
