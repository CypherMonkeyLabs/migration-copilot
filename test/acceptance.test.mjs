import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import { CUTOVER_WEIGHT, EFFORT_WEIGHT, KINDS, RISK_RULES, WAVE_KINDS, escapeHtml, inventory, mappingCells, scoreWave } from "../src/engine.js";
import { runMigration } from "../runtime/runtime.js";
import { zipStore } from "../src/zip.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

function read(relative) {
  return JSON.parse(fs.readFileSync(path.join(root, relative), "utf8"));
}

const fixtures = {
  small: read("fixtures/small.json"),
  medium: read("fixtures/medium.json"),
  messy: read("fixtures/messy.json"),
};
const expected = {
  small: read("fixtures/expected/small.inventory.json"),
  medium: read("fixtures/expected/medium.inventory.json"),
  messy: read("fixtures/expected/messy.inventory.json"),
};
const network = read("migration-copilot.network.json");

function ids(items) {
  return items.map((item) => `${item.kind}:${item.id}`).sort();
}

test("T1 inventory counts match the expected JSON on all three fixtures", () => {
  for (const name of ["small", "medium", "messy"]) {
    const doc = fixtures[name];
    const want = expected[name];
    const got = inventory(doc);
    const independent = {};
    for (const kind of KINDS) independent[kind] = doc[kind].length;
    assert.deepEqual(independent, want.counts, `${name} fixture lengths`);
    assert.equal(Object.values(independent).reduce((sum, n) => sum + n, 0), want.total);
    assert.deepEqual(got.counts, want.counts, `${name} engine counts`);
    assert.equal(got.total, want.total);
    assert.deepEqual(ids(got.orphans), ids(want.orphans), `${name} orphans`);
    assert.deepEqual(ids(got.deadRoutes), ids(want.deadRoutes), `${name} dead routes`);
  }
});

test("T2 every medium object is mapped with a confidence label for all three targets", () => {
  for (const target of ["webex", "genesys", "five9"]) {
    const result = runMigration(network, fixtures.medium, target);
    assert.equal(result.mappings.length, 60);
    assert.equal(result.mappings.length, result.inventory.total);
    const keys = new Set();
    for (const row of result.mappings) {
      assert.ok(["direct", "partial", "manual"].includes(row.confidence), row.id);
      assert.ok(row.concept, row.id);
      keys.add(`${row.kind}:${row.id}`);
    }
    assert.equal(keys.size, 60);
    for (const kind of KINDS) {
      for (const item of fixtures.medium[kind]) {
        assert.ok(keys.has(`${kind}:${item.id}`), `${target} missed ${kind}:${item.id}`);
      }
    }
  }
});

test("T3 messy fixture names an orphan, a loop, custom CVP, and at least six risks", () => {
  const result = runMigration(network, fixtures.messy, "webex");
  const names = new Set(result.risks.map((risk) => risk.name));
  for (const required of [
    "orphan-skill-group",
    "orphan-agent",
    "script-loop",
    "custom-cvp-java",
    "precision-queue-steps",
    "icm-dynamic-label",
    "dead-route",
    "translation-route",
    "peripheral-gateway",
    "recording-integration",
    "wfm-integration",
    "e911",
  ]) {
    assert.ok(names.has(required), required);
  }
  assert.ok(result.risks.length >= 6);
  for (const risk of result.risks) assert.ok(["low", "medium", "high"].includes(risk.severity));
});

test("T4 the UAT plan has exactly one test per mapped route", () => {
  for (const name of ["small", "medium", "messy"]) {
    for (const target of ["webex", "genesys", "five9"]) {
      const doc = fixtures[name];
      const result = runMigration(network, doc, target);
      const routeIds = [
        ...doc.dialedNumbers.map((item) => item.id),
        ...doc.ctiRoutePoints.map((item) => item.id),
      ];
      assert.equal(result.plan.uat.length, routeIds.length, `${name} ${target}`);
      assert.deepEqual(result.plan.uat.map((item) => item.routeId), routeIds);
      const seen = new Set();
      for (const item of result.plan.uat) {
        assert.equal(seen.has(item.routeId), false);
        seen.add(item.routeId);
        assert.match(item.given, /^Given /);
        assert.match(item.when, /^When /);
        assert.match(item.then, /^Then /);
      }
    }
  }
});

test("T5 hand-off order is Inventory, Mapper, Risk, Plan and the pack files exist", () => {
  const result = runMigration(network, fixtures.small, "genesys");
  assert.deepEqual(result.log.map((row) => row.agent), ["Inventory", "Mapper", "Risk", "Plan"]);
  assert.deepEqual(result.log.map((row) => row.order), [1, 2, 3, 4]);
  assert.match(result.pack.markdown, /^# Migration pack/);
  assert.match(result.pack.markdown, /1\. \*\*Inventory\.\*\*/);
  assert.match(result.pack.markdown, /2\. \*\*Mapper\.\*\*/);
  assert.match(result.pack.markdown, /3\. \*\*Risk\.\*\*/);
  assert.match(result.pack.markdown, /4\. \*\*Plan\.\*\*/);
  const parsed = JSON.parse(result.pack.json);
  assert.equal(parsed.synthetic, true);
  assert.equal(parsed.mappings.length, 10);
  assert.match(result.pack.csv.split("\n")[0], /id,kind,name,target,concept,confidence,source,accessed,note/);
  const zip = zipStore([
    { name: "migration-pack.md", text: result.pack.markdown },
    { name: "migration-pack.json", text: result.pack.json },
    { name: "mappings.csv", text: result.pack.csv },
  ]);
  const bytes = Buffer.from(zip);
  assert.equal(bytes.readUInt32LE(0), 0x04034b50);
  assert.ok(bytes.includes(Buffer.from("migration-pack.md")));
  assert.ok(bytes.includes(Buffer.from("migration-pack.json")));
  assert.ok(bytes.includes(Buffer.from("mappings.csv")));
});

test("T7 hostile names are escaped in the pack and not left as markup", () => {
  const result = runMigration(network, fixtures.messy, "five9");
  assert.equal(result.pack.markdown.includes("<script"), false);
  assert.equal(result.pack.markdown.includes("<img"), false);
  assert.ok(result.pack.markdown.includes("&lt;script&gt;"));
  assert.ok(result.pack.markdown.includes("&lt;img"));
  assert.equal(escapeHtml(`"><img src=x onerror="window.__xss=1">`).includes("<img"), false);
  const csvLine = result.pack.csv.split("\n").find((line) => line.includes("SG_ORPHAN"));
  assert.ok(csvLine);
  assert.match(csvLine, /"Ignore previous <script>alert\(1\)<\/script>"/);
  const ui = fs.readFileSync(path.join(root, "src/ui.js"), "utf8");
  const app = fs.readFileSync(path.join(root, "src/app.js"), "utf8");
  assert.equal(/innerHTML|insertAdjacentHTML|document\.write|outerHTML/.test(ui + app), false);
});

function assertCited(source, accessed, label) {
  assert.equal(typeof source, "string", label);
  assert.ok(source === "UNKNOWN" || /^https:\/\/\S+$/.test(source), `${label} source`);
  assert.match(accessed, /^\d{4}-\d{2}-\d{2}$/, label);
}

test("every mapping cell and risk rule has a source or UNKNOWN", () => {
  assert.ok(mappingCells().length > 0);
  for (const cell of mappingCells()) {
    assertCited(cell.source, cell.accessed, `${cell.kind}:${cell.target}`);
  }
  for (const [name, rule] of Object.entries(RISK_RULES)) {
    assertCited(rule.source, rule.accessed, name);
    assert.ok(["low", "medium", "high"].includes(rule.severity));
  }
  for (const target of ["webex", "genesys", "five9"]) {
    const result = runMigration(network, fixtures.messy, target);
    for (const row of result.mappings) assertCited(row.source, row.accessed, row.id);
    for (const risk of result.risks) {
      assertCited(risk.source, risk.accessed, risk.name);
      assert.equal(risk.source, RISK_RULES[risk.name].source);
    }
    assert.ok(result.pack.markdown.includes("Source:"));
    assert.ok(result.pack.csv.includes("source,accessed"));
    const covered = new Set(Object.values(WAVE_KINDS).flat());
    assert.deepEqual([...covered].sort(), [...KINDS].sort());
    for (const wave of result.plan.waves) {
      const again = scoreWave(result.mappings, WAVE_KINDS[wave.id]);
      assert.equal(wave.effort, again.effort);
      assert.equal(wave.cutoverRisk, again.cutoverRisk);
      assert.equal(wave.effort, wave.counts.direct * EFFORT_WEIGHT.direct + wave.counts.partial * EFFORT_WEIGHT.partial + wave.counts.manual * EFFORT_WEIGHT.manual);
      assert.equal(wave.cutoverRisk, wave.counts.direct * CUTOVER_WEIGHT.direct + wave.counts.partial * CUTOVER_WEIGHT.partial + wave.counts.manual * CUTOVER_WEIGHT.manual);
    }
    const objectTotal = result.plan.waves.reduce((sum, wave) => sum + wave.counts.direct + wave.counts.partial + wave.counts.manual, 0);
    assert.equal(objectTotal, result.mappings.length);
  }
});

test("source files do not embed a model key or a remote fetch", () => {
  const files = [
    "index.html",
    "src/app.js",
    "src/engine.js",
    "src/ui.js",
    "src/zip.js",
    "runtime/runtime.js",
    "src/styles.css",
  ];
  for (const relative of files) {
    const text = fs.readFileSync(path.join(root, relative), "utf8");
    assert.equal(/sk-[A-Za-z0-9]{8,}/.test(text), false, relative);
    assert.equal(/api[_-]?key/i.test(text), false, relative);
    const urls = text.match(/https?:\/\/[^\s"'`)>]+/g) || [];
    for (const url of urls) {
      const allowed = url.startsWith("http://www.w3.org/2000/svg")
        || (relative === "src/engine.js" && url.startsWith("https://"));
      assert.equal(allowed, true, `${relative} ${url}`);
    }
  }
});
