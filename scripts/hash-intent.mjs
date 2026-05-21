import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { hashIntent, toEip712Intent, validateIntent } from "../packages/core/src/index.js";

const [, , inputPath] = process.argv;

if (!inputPath) {
  console.error("Usage: npm run hash-intent -- <intent-or-vector.json>");
  process.exit(2);
}

let parsed;

try {
  parsed = JSON.parse(await readFile(resolve(inputPath), "utf8"));
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exit(2);
}

const intent = parsed && typeof parsed === "object" && "intent" in parsed ? parsed.intent : parsed;
const validation = validateIntent(intent);

if (!validation.ok) {
  console.log(JSON.stringify({ ok: false, errors: validation.errors }, null, 2));
  process.exit(1);
}

console.log(
  JSON.stringify(
    {
      ok: true,
      validation: { ok: true },
      intentHash: hashIntent(intent),
      eip712: toEip712Intent(intent)
    },
    null,
    2
  )
);
