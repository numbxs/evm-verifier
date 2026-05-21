import { spawnSync } from "node:child_process";
import { readdirSync, statSync } from "node:fs";
import { resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const targets = [
  resolve(root, "packages/core/src"),
  resolve(root, "packages/core/test"),
  resolve(root, "scripts")
];

let failed = false;

for (const filePath of targets.flatMap((target) => listJavaScriptFiles(target))) {
  const result = spawnSync(process.execPath, ["--check", filePath], {
    cwd: root,
    stdio: "inherit"
  });

  if (result.status !== 0) {
    failed = true;
  }
}

if (failed) {
  process.exitCode = 1;
}

function listJavaScriptFiles(path) {
  const stat = statSync(path);

  if (stat.isFile()) {
    return path.endsWith(".js") || path.endsWith(".mjs") ? [path] : [];
  }

  return readdirSync(path)
    .map((entry) => resolve(path, entry))
    .flatMap((entryPath) => listJavaScriptFiles(entryPath));
}
