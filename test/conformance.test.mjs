import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SHA = "349b090563e414c23acffd620d690e30dfa60952";
const checkout = "/tmp/agentic-web";

function ensureCheckout() {
  const head = fs.existsSync(path.join(checkout, ".git"))
    ? spawnSync("git", ["-C", checkout, "rev-parse", "HEAD"], { encoding: "utf8" }).stdout.trim()
    : "";
  if (head === SHA) return;
  fs.rmSync(checkout, { recursive: true, force: true });
  fs.mkdirSync(checkout, { recursive: true });
  const init = spawnSync("git", ["init"], { cwd: checkout, encoding: "utf8" });
  assert.equal(init.status, 0, init.stderr);
  spawnSync("git", ["remote", "add", "origin", "https://github.com/cognizant-ai-labs/agentic-web.git"], { cwd: checkout });
  const fetched = spawnSync("git", ["fetch", "--depth", "1", "origin", SHA], { cwd: checkout, encoding: "utf8" });
  assert.equal(fetched.status, 0, fetched.stderr);
  const checked = spawnSync("git", ["checkout", "--detach", "FETCH_HEAD"], { cwd: checkout, encoding: "utf8" });
  assert.equal(checked.status, 0, checked.stderr);
}

test("MC-01 challenge checker exits 0 on the manifest and network", () => {
  ensureCheckout();
  const head = spawnSync("git", ["-C", checkout, "rev-parse", "HEAD"], { encoding: "utf8" }).stdout.trim();
  assert.equal(head, SHA);
  const checker = path.join(checkout, "skills/agentify-website/scripts/build_network.mjs");
  const runtime = path.join(checkout, "skills/agentify-website/runtime");
  const run = spawnSync(process.execPath, [
    checker,
    path.join(root, "migration-copilot.hocon"),
    "--manifest",
    path.join(root, "agent-manifest.json"),
    "--runtime",
    runtime,
    "--out",
    path.join(root, "migration-copilot.network.json"),
    "--check",
  ], { encoding: "utf8" });
  assert.equal(run.status, 0, `${run.stdout}\n${run.stderr}`);
  assert.match(run.stdout, /OK: these files are up to date/);
  assert.match(run.stdout, /migration-copilot\.network\.json/);
});

test("MC-01 quoted MUSTs for a single-origin keyless site", () => {
  const network = JSON.parse(fs.readFileSync(path.join(root, "migration-copilot.network.json"), "utf8"));
  const manifest = JSON.parse(fs.readFileSync(path.join(root, "agent-manifest.json"), "utf8"));
  const hocon = fs.readFileSync(path.join(root, "migration-copilot.hocon"), "utf8");
  const page = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const runtime = fs.readFileSync(path.join(root, "runtime/runtime.js"), "utf8");

  // "The published form MUST preserve the Neuro SAN data model and MUST NOT depend on local includes, environment substitutions, or publisher-only file paths"
  assert.equal(/^\s*include\s/m.test(hocon), false);
  assert.equal(hocon.includes("${"), false);
  assert.ok(Array.isArray(network.tools));

  // "A network MUST explicitly name fields that may pass downstream or upstream."
  assert.deepEqual(network.sly_data.allow_downstream, []);
  assert.deepEqual(network.sly_data.allow_upstream, []);

  // "The runtime MUST fail closed and report unavailable capabilities clearly; it MUST NOT bypass browser security controls."
  assert.match(runtime, /does not call peer origins/);
  assert.deepEqual(manifest.peer_policy.allow_origins, []);
  assert.equal(manifest.peer_policy.mode, "closed");

  // "The minimum interoperable network definition MUST be declarative data."
  assert.equal(typeof network, "object");
  assert.equal(network.tools.every((tool) => typeof tool.instructions === "string" || tool.instructions === undefined), true);

  // "A conforming runtime MUST be usable from a normal web page and MUST execute the published graph in JavaScript."
  assert.match(page, /<script type="module" src="\.\/src\/app\.js"><\/script>/);
  assert.match(page, /connect-src 'self'/);

  // "When BYOK is offered, the user MUST be able to select or enter the permitted router base URL, model, and credential"
  // BYOK is not offered. The lab refuses a key.
  assert.equal(manifest.inference.byok, false);

  // "A conforming runtime MUST NOT place it in URLs, manifests, agent network specification, prompts, action arguments, traces, analytics, or peer-site requests."
  const joined = `${hocon}\n${JSON.stringify(manifest)}\n${runtime}`;
  assert.equal(/sk-[A-Za-z0-9]{8,}/.test(joined), false);
  assert.equal(/api[_-]?key\s*[:=]/i.test(joined), false);

  // "Private-context fields MUST NOT pass from one network invocation to another by default."
  assert.equal(network.sly_data.allow_downstream.length, 0);
  assert.equal(network.sly_data.allow_upstream.length, 0);
});
