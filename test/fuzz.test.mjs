import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import fc from "fast-check";
import { MigrationInputError } from "../src/engine.js";
import { runMigration } from "../runtime/runtime.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const network = JSON.parse(fs.readFileSync(path.join(root, "migration-copilot.network.json"), "utf8"));
const seed = 20261209;
const runs = 500;

const label = fc.oneof(
  fc.string({ maxLength: 24 }),
  fc.constant("<script>alert(1)</script>"),
  fc.constant("名前"),
  fc.constant(""),
);

const row = fc.record({
  id: fc.option(label, { nil: undefined }),
  name: fc.option(label, { nil: undefined }),
  callTypeId: fc.option(fc.string({ maxLength: 8 }), { nil: undefined }),
  scriptId: fc.option(fc.string({ maxLength: 8 }), { nil: undefined }),
  skillGroupIds: fc.option(fc.array(fc.string({ maxLength: 6 }), { maxLength: 2 }), { nil: undefined }),
  customJava: fc.option(fc.boolean(), { nil: undefined }),
  kind: fc.option(fc.constantFrom("recording", "wfm", "e911", "phonebook"), { nil: undefined }),
  nodes: fc.option(fc.array(fc.record({
    id: fc.string({ maxLength: 4 }),
    type: fc.constantFrom("start", "queue", "dynamic-label"),
    targetId: fc.string({ maxLength: 6 }),
  }), { maxLength: 3 }), { nil: undefined }),
  edges: fc.option(fc.array(fc.record({
    from: fc.string({ maxLength: 4 }),
    to: fc.string({ maxLength: 4 }),
  }), { maxLength: 3 }), { nil: undefined }),
  steps: fc.option(fc.array(fc.constant({ terms: ["language = en"] }), { maxLength: 2 }), { nil: undefined }),
}, { requiredKeys: [] });

const smallList = fc.array(row, { maxLength: 4 });

const plainExport = fc.record({
  callTypes: smallList,
  dialedNumbers: smallList,
  skillGroups: smallList,
  precisionQueues: smallList,
  agents: smallList,
  scripts: smallList,
  cvpApps: smallList,
  ctiRoutePoints: smallList,
  translationRoutes: smallList,
  peripheralGateways: smallList,
  integrations: smallList,
});

const cyclic = fc.constant({
  callTypes: [{ id: "CT_A", name: "loop <x>", scriptId: "SCR_A" }],
  scripts: [{
    id: "SCR_A",
    name: "cycle",
    nodes: [{ id: "a", type: "start" }, { id: "b", type: "queue", targetId: "SG_A" }],
    edges: [{ from: "a", to: "b" }, { from: "b", to: "a" }],
  }],
  dialedNumbers: [{ id: "DN_A", name: "back", callTypeId: "CT_A" }],
  skillGroups: [{ id: "SG_A", name: "used" }],
});

const hostile = fc.oneof(
  plainExport,
  cyclic,
  fc.constant(JSON.parse('{"__proto__":{"polluted":true},"callTypes":[]}')),
  fc.constant(JSON.parse('{"constructor":{"polluted":true},"agents":[]}')),
  fc.constant(JSON.parse('{"prototype":{"polluted":true},"scripts":[]}')),
  fc.constant({ callTypes: "nope" }),
  fc.constant({ agents: null }),
  fc.constant({ dialedNumbers: [1, "x", null] }),
  fc.constant([]),
  fc.constant(null),
);

function prototypeNames() {
  return Object.getOwnPropertyNames(Object.prototype).sort().join("|");
}

function run(doc) {
  return runMigration(network, doc, "webex");
}

test("MC-13 fuzz properties, 500 runs, seed 20261209", () => {
  const before = prototypeNames();
  fc.assert(fc.property(hostile, (doc) => {
    try {
      run(doc);
      return true;
    } catch (error) {
      return error instanceof MigrationInputError && error.name === "MigrationInputError";
    }
  }), { numRuns: runs, seed });

  fc.assert(fc.property(hostile, (doc) => {
    try {
      run(doc);
    } catch (error) {
      if (!(error instanceof MigrationInputError)) throw error;
    }
    return prototypeNames() === before && Object.prototype.polluted === undefined;
  }), { numRuns: runs, seed });

  fc.assert(fc.property(hostile, (doc) => {
    try {
      const result = run(doc);
      return !result.pack.markdown.includes("<");
    } catch (error) {
      return error instanceof MigrationInputError;
    }
  }), { numRuns: runs, seed });

  fc.assert(fc.property(fc.integer({ min: 1, max: 3 }), () => {
    const doc = {
      agents: Array.from({ length: 10000 }, (_, index) => ({
        id: `AG_${index}`,
        name: index % 17 === 0 ? `name <${index}>` : `Lab ${index}`,
        skillGroupIds: [],
      })),
    };
    const started = Date.now();
    const result = run(doc);
    const elapsed = Date.now() - started;
    assert.equal(result.inventory.total, 10000);
    assert.equal(result.pack.markdown.includes("<"), false);
    assert.ok(elapsed < 2000, `elapsed ${elapsed}`);
    return true;
  }), { numRuns: runs, seed });
});
