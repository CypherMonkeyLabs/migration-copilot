/**
 * Browser checks for the hand-off, the download, same-origin requests, and hostile names.
 * Uses the Chrome already on this machine. Does not download a browser.
 */
import fs from "node:fs";
import net from "node:net";
import os from "node:os";
import path from "node:path";
import { spawn } from "node:child_process";
import { fileURLToPath } from "node:url";
import puppeteer from "puppeteer-core";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const port = Number(process.env.PORT || 8765);
const origin = `http://127.0.0.1:${port}`;
const shots = path.join(root, "screenshots");
const downloadDir = fs.mkdtempSync(path.join(os.tmpdir(), "mc-download-"));
fs.mkdirSync(shots, { recursive: true });

function waitForPort() {
  return new Promise((resolve, reject) => {
    const started = Date.now();
    const tick = () => {
      const socket = net.connect(port, "127.0.0.1", () => {
        socket.end();
        resolve();
      });
      socket.on("error", () => {
        if (Date.now() - started > 8000) reject(new Error("server did not start"));
        else setTimeout(tick, 40);
      });
    };
    tick();
  });
}

const server = spawn(process.execPath, ["cli/serve.mjs"], {
  cwd: root,
  env: { ...process.env, PORT: String(port) },
  stdio: ["ignore", "pipe", "pipe"],
});

const requests = [];
const failures = [];

try {
  await waitForPort();
  const browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || ["/usr/local/bin/google-chrome", "/usr/bin/google-chrome", "/usr/bin/chromium", "/usr/bin/chromium-browser"].find((p) => fs.existsSync(p)),
    headless: true,
    args: [
      "--no-sandbox",
      "--disable-dev-shm-usage",
      "--disable-background-networking",
      "--disable-component-update",
      "--disable-default-apps",
      "--disable-sync",
    ],
  });
  const page = await browser.newPage();
  await page.setViewport({ width: 1280, height: 800 });
  page.on("request", (request) => requests.push(request.url()));
  page.on("pageerror", (error) => failures.push(String(error)));
  page.on("console", (message) => {
    if (message.type() === "error") failures.push(message.text());
  });

  await page.goto(origin, { waitUntil: "networkidle0" });
  const lab = await page.$eval(".lab", (node) => node.textContent);
  if (lab !== "LAB") throw new Error(`LAB label was ${lab}`);
  await page.screenshot({ path: path.join(shots, "01-lab-home.png") });

  await page.select("#fixture", "small");
  await page.select("#target", "webex");
  await page.click("#run");
  await page.waitForSelector(".handoff");
  const agents = await page.$$eval(".handoff-row", (rows) => rows.map((row) => row.textContent));
  const joined = agents.join(" | ");
  if (!/1\. Inventory:/.test(joined) || !/2\. Mapper:/.test(joined) || !/3\. Risk:/.test(joined) || !/4\. Plan:/.test(joined)) {
    throw new Error(`Hand-off order: ${joined}`);
  }
  await page.screenshot({ path: path.join(shots, "02-handoff-inventory.png") });

  await page.evaluate(() => document.querySelector(".switcher button:last-child").click());
  await page.waitForFunction(() => document.querySelector(".graph-title")?.textContent?.includes("After"));
  await page.evaluate(() => document.querySelector(".canvas")?.scrollIntoView());
  await page.screenshot({ path: path.join(shots, "03-after-diagram.png") });
  const mermaid = await page.$eval(".mermaid", (node) => node.textContent);
  if (!mermaid.includes("flowchart LR")) throw new Error("Mermaid source missing");

  const client = await page.createCDPSession();
  await client.send("Browser.setDownloadBehavior", {
    behavior: "allow",
    downloadPath: downloadDir,
    eventsEnabled: true,
  });
  await page.click("#download");
  const zipPath = path.join(downloadDir, "migration-pack.zip");
  const started = Date.now();
  while (!fs.existsSync(zipPath)) {
    if (Date.now() - started > 5000) throw new Error("Pack did not download");
    await new Promise((resolve) => setTimeout(resolve, 50));
  }
  const zip = fs.readFileSync(zipPath);
  if (!zip.includes(Buffer.from("migration-pack.md"))) throw new Error("Zip missing markdown");
  if (!zip.includes(Buffer.from("mappings.csv"))) throw new Error("Zip missing csv");
  if (!zip.includes(Buffer.from("**Inventory.**"))) throw new Error("Zip missing hand-off");

  await page.evaluate(() => { window.__xss = 0; });
  await page.select("#fixture", "messy");
  await page.select("#target", "five9");
  await page.click("#run");
  await page.waitForFunction(() => document.body.textContent.includes("script-loop") && document.body.textContent.includes("custom-cvp-java"));
  const xss = await page.evaluate(() => ({
    flag: window.__xss,
    images: document.querySelectorAll("img").length,
    scripts: document.scripts.length,
    rawScript: document.body.innerHTML.includes("<script>alert"),
    rawImage: document.body.innerHTML.includes("<img"),
    sawEscaped: document.body.innerHTML.includes("&lt;script&gt;"),
  }));
  if (xss.flag !== 0) throw new Error(`xss flag ${xss.flag}`);
  if (xss.images !== 0) throw new Error(`unexpected images ${xss.images}`);
  if (xss.scripts !== 1) throw new Error(`script tags ${xss.scripts}`);
  if (xss.rawScript || xss.rawImage) throw new Error(`raw markup leaked ${JSON.stringify(xss)}`);
  if (!xss.sawEscaped) throw new Error("escaped script text was not shown");

  const external = requests.filter((url) => !url.startsWith(origin) && !url.startsWith("blob:") && !url.startsWith("data:"));
  if (external.length) throw new Error(`External requests: ${external.join(", ")}`);
  if (failures.length) throw new Error(`Page errors: ${failures.join(" | ")}`);

  console.log(JSON.stringify({
    lab,
    handoff: agents,
    mermaidStarts: mermaid.slice(0, 40),
    zipBytes: zip.length,
    zipPath,
    xss,
    requestCount: requests.length,
    requests,
    screenshots: [
      "screenshots/01-lab-home.png",
      "screenshots/02-handoff-inventory.png",
      "screenshots/03-after-diagram.png",
    ],
  }, null, 2));
  await browser.close();
} finally {
  server.kill("SIGTERM");
}
