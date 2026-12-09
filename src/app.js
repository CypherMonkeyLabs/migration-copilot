import { readPolicy, runMigration } from "../runtime/runtime.js";
import { renderError, renderReport } from "./ui.js";
import { zipStore } from "./zip.js";

const manifestUrl = "./agent-manifest.json";
const linksUrl = "./links.json";
const report = document.querySelector("#report");
const status = document.querySelector("#status");
const fixtureSelect = document.querySelector("#fixture");
const targetSelect = document.querySelector("#target");
const fileInput = document.querySelector("#file");
const runButton = document.querySelector("#run");
const downloadButton = document.querySelector("#download");

let current = null;
let uploaded = null;

async function readJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Could not read ${url}`);
  return response.json();
}

function setStatus(text) {
  status.textContent = text;
}

async function selectedExport() {
  if (uploaded) return uploaded;
  const name = fixtureSelect.value;
  return readJson(`./fixtures/${name}.json`);
}

async function run() {
  runButton.disabled = true;
  setStatus("Running the four agents…");
  try {
    const manifest = await readJson(manifestUrl);
    const links = await readJson(linksUrl);
    const policy = readPolicy(manifest, links);
    const network = await readJson(policy.hocon);
    const doc = await selectedExport();
    current = runMigration(network, doc, targetSelect.value);
    renderReport(report, current);
    downloadButton.disabled = false;
    setStatus(`${current.inventory.total} objects. Pack is ready.`);
  } catch (error) {
    current = null;
    downloadButton.disabled = true;
    renderError(report, error);
    setStatus("Stopped.");
  } finally {
    runButton.disabled = false;
  }
}

function downloadPack() {
  if (!current) return;
  const bytes = zipStore([
    { name: "migration-pack.md", text: current.pack.markdown },
    { name: "migration-pack.json", text: current.pack.json },
    { name: "mappings.csv", text: current.pack.csv },
  ]);
  const blob = new Blob([bytes], { type: "application/zip" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "migration-pack.zip";
  document.body.append(link);
  link.click();
  link.remove();
  setStatus("Downloaded migration-pack.zip");
}

fixtureSelect.addEventListener("change", () => {
  uploaded = null;
  fileInput.value = "";
});

fileInput.addEventListener("change", async () => {
  const file = fileInput.files?.[0];
  if (!file) return;
  try {
    uploaded = JSON.parse(await file.text());
    setStatus(`Loaded ${file.name}. Still local.`);
  } catch (error) {
    uploaded = null;
    renderError(report, error);
  }
});

runButton.addEventListener("click", () => {
  run();
});

downloadButton.addEventListener("click", downloadPack);

setStatus("Choose a synthetic export and a target, then run.");
