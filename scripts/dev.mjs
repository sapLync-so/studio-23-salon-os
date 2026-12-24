import { spawn } from "node:child_process";

const api = spawn("node", ["--import", "tsx", "scripts/dev-api.mjs"], {
  stdio: "inherit",
  env: { ...process.env, API_PORT: process.env.API_PORT ?? "3001" },
});

const vite = spawn("npm", ["run", "dev:vite"], { stdio: "inherit", shell: true });

function shutdown() {
  api.kill("SIGTERM");
  vite.kill("SIGTERM");
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);