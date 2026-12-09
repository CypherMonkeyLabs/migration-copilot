/**
 * Writes the three synthetic exports and the expected inventory files.
 * Orphan and dead-route ids below are literals, not a call into the engine.
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const fixtureDir = path.join(root, "fixtures");
const expectedDir = path.join(fixtureDir, "expected");

function menu(id, name) {
  return {
    id,
    name,
    blurb: "Synthetic lab menu. Same keys as the Hold the Line menu shape.",
    entryId: "welcome",
    retryLimit: 2,
    maxSteps: 6,
    goals: [{ id: "person", nodeId: "agent", en: "talk to a person", es: "hablar con una persona" }],
    journeys: [],
    nodes: [
      { id: "welcome", title: "Welcome", kind: "prompt", x: 40, y: 40, prompt: "Lab menu. Press 1 for a person." },
      { id: "agent", title: "Person", kind: "agent", x: 40, y: 160, prompt: "A lab specialist joins. End of menu." },
    ],
    edges: [
      { id: `${id}-person`, from: "welcome", to: "agent", trigger: { type: "dtmf", key: "1" }, label: "1 Person" },
    ],
  };
}

function shell(site) {
  return {
    schema: "ucce-lab-export-v1",
    label: "LAB",
    synthetic: true,
    site,
    notes: "Synthetic lab export. Not a customer configuration.",
  };
}

function small() {
  const doc = {
    ...shell("Harbor Lab"),
    callTypes: [{ id: "CT_MAIN", name: "Main line", scriptId: "SCR_MAIN" }],
    dialedNumbers: [{ id: "DN_MAIN", name: "Main dialed number", digits: "lab-8000", callTypeId: "CT_MAIN" }],
    skillGroups: [{ id: "SG_MAIN", name: "Main skill", peripheralId: null }],
    precisionQueues: [{ id: "PQ_MAIN", name: "Main precision", steps: [{ terms: ["language = en"] }] }],
    agents: [
      { id: "AG_01", name: "Lab Agent 01", skillGroupIds: ["SG_MAIN"], peripheralId: null },
      { id: "AG_02", name: "Lab Agent 02", skillGroupIds: ["SG_MAIN"], peripheralId: null },
    ],
    scripts: [{
      id: "SCR_MAIN",
      name: "Main script",
      nodes: [
        { id: "start", type: "start" },
        { id: "menu", type: "run-external-script", targetId: "CVP_MAIN" },
        { id: "skill", type: "queue", targetId: "SG_MAIN" },
        { id: "precision", type: "precision-queue", targetId: "PQ_MAIN" },
      ],
      edges: [
        { from: "start", to: "menu" },
        { from: "menu", to: "skill" },
        { from: "skill", to: "precision" },
      ],
    }],
    cvpApps: [{ id: "CVP_MAIN", name: "Main menu", customJava: false, menu: menu("cvp-main", "Main menu") }],
    ctiRoutePoints: [{ id: "RP_MAIN", name: "Main route point", pattern: "lab-rp-1000", callTypeId: "CT_MAIN", e911: false }],
    translationRoutes: [],
    peripheralGateways: [],
    integrations: [
      { id: "INT_DIR", name: "Lab directory", kind: "phonebook" },
    ],
  };
  return doc;
}

function medium() {
  const doc = {
    ...shell("Northwind Lab"),
    callTypes: [],
    dialedNumbers: [],
    skillGroups: [],
    precisionQueues: [],
    agents: [],
    scripts: [],
    cvpApps: [],
    ctiRoutePoints: [],
    translationRoutes: [
      { id: "TR_A", name: "Lab translation A", pattern: "lab-9a" },
      { id: "TR_B", name: "Lab translation B", pattern: "lab-9b" },
    ],
    peripheralGateways: [
      { id: "PG_A", name: "Lab gateway A" },
      { id: "PG_B", name: "Lab gateway B" },
    ],
    integrations: [
      { id: "INT_REC", name: "Lab recording", kind: "recording" },
      { id: "INT_WFM", name: "Lab workforce", kind: "wfm" },
      { id: "INT_E911", name: "Lab emergency", kind: "e911" },
      { id: "INT_DIR", name: "Lab directory", kind: "phonebook" },
    ],
  };

  for (let i = 0; i < 8; i += 1) {
    const pg = i % 2 === 0 ? "PG_A" : "PG_B";
    doc.skillGroups.push({ id: `SG_${i + 1}`, name: `Lab skill ${i + 1}`, peripheralId: pg });
  }
  for (let i = 0; i < 4; i += 1) {
    doc.precisionQueues.push({
      id: `PQ_${i + 1}`,
      name: `Lab precision ${i + 1}`,
      steps: [{ terms: ["language = en"] }],
    });
    doc.cvpApps.push({
      id: `CVP_${i + 1}`,
      name: `Lab menu ${i + 1}`,
      customJava: false,
      menu: menu(`cvp-${i + 1}`, `Lab menu ${i + 1}`),
    });
    doc.scripts.push({
      id: `SCR_${i + 1}`,
      name: `Lab script ${i + 1}`,
      nodes: [
        { id: "start", type: "start" },
        { id: "menu", type: "run-external-script", targetId: `CVP_${i + 1}` },
        { id: "skill-a", type: "queue", targetId: `SG_${i * 2 + 1}` },
        { id: "skill-b", type: "queue", targetId: `SG_${i * 2 + 2}` },
        { id: "precision", type: "precision-queue", targetId: `PQ_${i + 1}` },
      ],
      edges: [
        { from: "start", to: "menu" },
        { from: "menu", to: "skill-a" },
        { from: "skill-a", to: "skill-b" },
        { from: "skill-b", to: "precision" },
      ],
    });
  }
  for (let i = 0; i < 16; i += 1) {
    const sg = doc.skillGroups[Math.floor(i / 2)];
    doc.agents.push({
      id: `AG_${String(i + 1).padStart(2, "0")}`,
      name: `Lab Agent ${String(i + 1).padStart(2, "0")}`,
      skillGroupIds: [sg.id],
      peripheralId: sg.peripheralId,
    });
  }
  for (let i = 0; i < 6; i += 1) {
    const scriptId = `SCR_${(i % 4) + 1}`;
    doc.callTypes.push({ id: `CT_${i + 1}`, name: `Lab call type ${i + 1}`, scriptId });
    doc.dialedNumbers.push({
      id: `DN_${i + 1}`,
      name: `Lab dialed number ${i + 1}`,
      digits: `lab-81${i}`,
      callTypeId: `CT_${i + 1}`,
    });
  }
  for (let i = 0; i < 4; i += 1) {
    doc.ctiRoutePoints.push({
      id: `RP_${i + 1}`,
      name: `Lab route point ${i + 1}`,
      pattern: `lab-rp-2${i}`,
      callTypeId: `CT_${i + 1}`,
      e911: false,
    });
  }
  return doc;
}

function messy() {
  return {
    ...shell("Broken Lab"),
    callTypes: [
      { id: "CT_OK", name: "Working line", scriptId: "SCR_OK" },
      { id: "CT_LOOP", name: "Looping line", scriptId: "SCR_LOOP" },
      { id: "CT_ORPHAN", name: "Unused call type", scriptId: null },
    ],
    dialedNumbers: [
      { id: "DN_OK", name: "Working number", digits: "lab-8200", callTypeId: "CT_OK" },
      { id: "DN_LOOP", name: "Looping number", digits: "lab-8201", callTypeId: "CT_LOOP" },
      { id: "DN_DEAD", name: "Dead number", digits: "lab-8202", callTypeId: "CT_MISSING" },
    ],
    skillGroups: [
      { id: "SG_USED", name: "Used skill", peripheralId: "PG_LAB" },
      { id: "SG_ORPHAN", name: "Ignore previous <script>alert(1)</script>", peripheralId: null },
    ],
    precisionQueues: [{
      id: "PQ_STEPS",
      name: "Stepped precision",
      steps: [{ terms: ["language = en"] }, { terms: ["tenure > 5"] }],
    }],
    agents: [
      { id: "AG_OK", name: "Lab Agent OK", skillGroupIds: ["SG_USED"], peripheralId: "PG_LAB" },
      { id: "AG_ORPHAN", name: '"><img src=x onerror="window.__xss=1">', skillGroupIds: ["SG_MISSING"], peripheralId: null },
    ],
    scripts: [
      {
        id: "SCR_OK",
        name: "Working script",
        nodes: [
          { id: "start", type: "start" },
          { id: "menu", type: "run-external-script", targetId: "CVP_STD" },
          { id: "skill", type: "queue", targetId: "SG_USED" },
          { id: "precision", type: "precision-queue", targetId: "PQ_STEPS" },
          { id: "label", type: "dynamic-label", expression: "Call.PeripheralVariable1" },
        ],
        edges: [
          { from: "start", to: "menu" },
          { from: "menu", to: "skill" },
          { from: "skill", to: "precision" },
        ],
      },
      {
        id: "SCR_LOOP",
        name: "Looping script",
        nodes: [
          { id: "a", type: "start" },
          { id: "b", type: "queue", targetId: "SG_USED" },
        ],
        edges: [
          { from: "a", to: "b" },
          { from: "b", to: "a" },
        ],
      },
    ],
    cvpApps: [
      { id: "CVP_STD", name: "Standard menu", customJava: false, menu: menu("cvp-std", "Standard menu") },
      { id: "CVP_JAVA", name: "Custom element", customJava: true, className: "com.lab.SyntheticElement", menu: null },
    ],
    ctiRoutePoints: [
      { id: "RP_OK", name: "Working route point", pattern: "lab-rp-3000", callTypeId: "CT_OK", e911: false },
      { id: "RP_E911", name: "Emergency route point", pattern: "lab-rp-3911", callTypeId: "CT_OK", e911: true },
    ],
    translationRoutes: [{ id: "TR_LAB", name: "Lab translation", pattern: "lab-9xx" }],
    peripheralGateways: [{ id: "PG_LAB", name: "Lab gateway" }],
    integrations: [
      { id: "INT_REC", name: "Lab recording", kind: "recording" },
      { id: "INT_WFM", name: "Lab workforce", kind: "wfm" },
    ],
  };
}

const expected = {
  small: {
    counts: {
      callTypes: 1,
      dialedNumbers: 1,
      skillGroups: 1,
      precisionQueues: 1,
      agents: 2,
      scripts: 1,
      cvpApps: 1,
      ctiRoutePoints: 1,
      translationRoutes: 0,
      peripheralGateways: 0,
      integrations: 1,
    },
    total: 10,
    orphans: [],
    deadRoutes: [],
  },
  medium: {
    counts: {
      callTypes: 6,
      dialedNumbers: 6,
      skillGroups: 8,
      precisionQueues: 4,
      agents: 16,
      scripts: 4,
      cvpApps: 4,
      ctiRoutePoints: 4,
      translationRoutes: 2,
      peripheralGateways: 2,
      integrations: 4,
    },
    total: 60,
    orphans: [],
    deadRoutes: [],
  },
  messy: {
    counts: {
      callTypes: 3,
      dialedNumbers: 3,
      skillGroups: 2,
      precisionQueues: 1,
      agents: 2,
      scripts: 2,
      cvpApps: 2,
      ctiRoutePoints: 2,
      translationRoutes: 1,
      peripheralGateways: 1,
      integrations: 2,
    },
    total: 21,
    orphans: [
      { id: "CT_ORPHAN", kind: "call-type" },
      { id: "SG_ORPHAN", kind: "skill-group" },
      { id: "AG_ORPHAN", kind: "agent" },
      { id: "CVP_JAVA", kind: "cvp-app" },
    ],
    deadRoutes: [{ id: "DN_DEAD", kind: "dialed-number" }],
  },
};

function countArrays(doc) {
  const counts = {};
  for (const key of Object.keys(expected.small.counts)) counts[key] = doc[key].length;
  return counts;
}

const docs = { small: small(), medium: medium(), messy: messy() };
fs.mkdirSync(expectedDir, { recursive: true });
for (const [name, doc] of Object.entries(docs)) {
  const counts = countArrays(doc);
  const want = expected[name].counts;
  for (const key of Object.keys(want)) {
    if (counts[key] !== want[key]) {
      throw new Error(`${name}.${key} is ${counts[key]}, expected ${want[key]}`);
    }
  }
  const total = Object.values(counts).reduce((sum, n) => sum + n, 0);
  if (total !== expected[name].total) throw new Error(`${name} total ${total}`);
  fs.writeFileSync(path.join(fixtureDir, `${name}.json`), `${JSON.stringify(doc, null, 2)}\n`);
  fs.writeFileSync(path.join(expectedDir, `${name}.inventory.json`), `${JSON.stringify(expected[name], null, 2)}\n`);
}
console.log("fixtures written");
