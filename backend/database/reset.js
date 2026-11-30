import { execSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";

const __dirname = dirname(fileURLToPath(import.meta.url));

console.log("Reset database: schema + seed ...");
execSync("node database/migrate.js", { stdio: "inherit", cwd: join(__dirname, "..") });
execSync("node database/seed.js", { stdio: "inherit", cwd: join(__dirname, "..") });
console.log("Database berhasil direset.");