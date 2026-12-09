import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import Ajv from "ajv";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

test("MC-04 ajv accepts the A2A v1.0.1 discovery card", () => {
  const schema = JSON.parse(fs.readFileSync(path.join(root, "test/a2a-agent-card.schema.json"), "utf8"));
  const card = JSON.parse(fs.readFileSync(path.join(root, ".well-known/agent-card.json"), "utf8"));
  const ajv = new Ajv({ allErrors: true, strict: false });
  const valid = ajv.validate(schema, card);
  assert.equal(valid, true, JSON.stringify(ajv.errors));
  const ids = card.skills.map((skill) => skill.id);
  assert.deepEqual(ids, ["inventory", "mapper", "risk", "plan"]);
  for (const skill of card.skills) assert.ok(skill.tags.length > 0);
  assert.match(card.description, /LAB/);
  assert.equal(card.supportedInterfaces[0].url, "https://example.com/lab/migration-copilot");
  const index = JSON.parse(fs.readFileSync(path.join(root, "agent-card.json"), "utf8"));
  assert.equal(index.a2a, "./.well-known/agent-card.json");
});
