#!/usr/bin/env node
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { runMigration } from "../runtime/runtime.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function args(argv) {
  const out = { fixture: "", target: "webex", outDir: "" };
  for (let i = 0; i < argv.length; i += 1) {
    const token = argv[i];
    if (token === "--fixture") out.fixture = argv[++i];
    else if (token === "--target") out.target = argv[++i];
    else if (token === "--out") out.outDir = argv[++i];
    else throw new Error(`Unknown argument ${token}`);
  }
  if (!out.fixture || !out.outDir) {
    throw new Error("Usage: node cli/migrate.mjs --fixture fixtures/small.json --target webex --out /tmp/mc-pack");
  }
  return out;
}

const options = args(process.argv.slice(2));
const doc = JSON.parse(fs.readFileSync(options.fixture, "utf8"));
const network = JSON.parse(fs.readFileSync(path.join(root, "migration-copilot.network.json"), "utf8"));
const result = runMigration(network, doc, options.target);
fs.mkdirSync(options.outDir, { recursive: true });
fs.writeFileSync(path.join(options.outDir, "migration-pack.md"), result.pack.markdown);
fs.writeFileSync(path.join(options.outDir, "migration-pack.json"), result.pack.json);
fs.writeFileSync(path.join(options.outDir, "mappings.csv"), result.pack.csv);
fs.writeFileSync(path.join(options.outDir, "handoff.json"), `${JSON.stringify(result.log, null, 2)}\n`);
for (const row of result.log) console.log(`${row.order}. ${row.agent}: ${row.summary}`);
console.log(`pack: ${options.outDir}`);
