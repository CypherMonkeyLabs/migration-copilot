/**
 * Deterministic migration engine. Shared by the browser and the CLI.
 * No network. No model. Synthetic lab exports only.
 *
 * Object vocabulary follows the UC Lab campus
 * (github.com/CypherMonkeyLabs/uc-lab-free-university-mesmerizing):
 * call type, dialed number, skill group, precision queue, agent,
 * ICM script, CVP application, CUCM CTI route point.
 * IVR menus use the Hold the Line shape: id, entryId, nodes, edges, goals.
 */

export const KINDS = [
  "callTypes",
  "dialedNumbers",
  "skillGroups",
  "precisionQueues",
  "agents",
  "scripts",
  "cvpApps",
  "ctiRoutePoints",
  "translationRoutes",
  "peripheralGateways",
  "integrations",
];

export const TARGETS = ["webex", "genesys", "five9"];

const TARGET_LABEL = {
  webex: "Webex Contact Center",
  genesys: "Genesys Cloud",
  five9: "Five9",
};

const ORPHAN_KIND = {
  callTypes: "call-type",
  scripts: "script",
  agents: "agent",
  skillGroups: "skill-group",
  precisionQueues: "precision-queue",
  cvpApps: "cvp-app",
};

/** Access date for every citation below. Arizona calendar day of the fetch. */
export const SOURCE_ACCESSED = "2026-12-09";

const SRC = {
  ciscoRoute: "https://www.cisco.com/c/en/us/td/docs/voice_ip_comm/cust_contact/contact_center/icm_enterprise/icm_enterprise_15_0_1/configuration/guide/ucce_b_1501_configuration-guide-for-cisco-unified-icm-enterprise-release/ucce_m_1501_routing-a-call.html",
  ciscoPq: "https://www.cisco.com/c/en/us/td/docs/voice_ip_comm/cust_contact/contact_center/icm_enterprise/icm_enterprise_15_0_1/administration/guide/ucce_b_150_administration-guide-for-cisco-unified-contact-center-enterprise/ucce_m_150_precision-queues.html",
  wxEntry: "https://help.webex.com/en-us/article/ewuay1/Set-up-a-channel-in-Webex-Contact-Center",
  wxQueue: "https://help.webex.com/en-us/article/np2fdx/Understand-Routing-and-Queueing-in-Webex-Contact-Center",
  wxFlow: "https://help.webex.com/en-us/article/nhovcy4/Webex-Contact-Center-Flow-Designer",
  gcRoute: "https://help.mypurecloud.com/articles/advanced-routing-overview/",
  gcCases: "https://docs.genesys.com/extensions/PrincePDF/pdf/UseCases-Current-GenesysCloud.pdf",
  gcMatrix: "https://help.mypurecloud.com/wp-content/uploads/2022/12/GC_feature_matrix_summary.pdf",
  f9Dnis: "https://documentation.five9.com/bundle/campaign-admin/page/campaign-admin/configuring-campaigns/configuring-DNIS-inbound-campaign.htm",
  f9Skill: "https://documentation.five9.com/bundle/admin-console/page/admin-console/skills/_ch-user-skills.htm",
  f9User: "https://documentation.five9.com/bundle/admin-console/page/admin-console/users/user-skills.htm",
  f9Rec: "https://documentation.five9.com/bundle/campaign-admin/page/campaign-admin/configuring-campaigns/configuring-call-recording.htm",
};

function cite(concept, confidence, source) {
  return { concept, confidence, source, accessed: SOURCE_ACCESSED };
}

function unknown(concept, confidence) {
  return { concept, confidence, source: "UNKNOWN", accessed: SOURCE_ACCESSED };
}

/**
 * One cell per target. `source` is an official page fetched on SOURCE_ACCESSED, or UNKNOWN.
 * A page defines the named concept. It is not a vendor migration certificate.
 */
export const MAPPING_TABLE = {
  callTypes: {
    webex: cite("Entry point", "direct", SRC.wxEntry),
    genesys: cite("Inbound route", "direct", SRC.gcCases),
    five9: cite("Campaign DNIS", "partial", SRC.f9Dnis),
  },
  dialedNumbers: {
    webex: cite("Entry point dialed number", "direct", SRC.wxEntry),
    genesys: cite("DNIS", "direct", SRC.gcCases),
    five9: cite("DNIS", "direct", SRC.f9Dnis),
  },
  skillGroups: {
    webex: cite("Queue and skill", "direct", SRC.wxQueue),
    genesys: cite("Queue and skill", "direct", SRC.gcRoute),
    five9: cite("Skill", "direct", SRC.f9Skill),
  },
  precisionQueues: {
    webex: cite("Skill-based queue", "partial", SRC.wxQueue),
    genesys: cite("Queue with skill expression", "partial", SRC.gcRoute),
    five9: cite("Skill", "partial", SRC.f9Skill),
  },
  agents: {
    webex: cite("User", "direct", SRC.wxFlow),
    genesys: cite("User", "direct", SRC.gcRoute),
    five9: cite("User", "direct", SRC.f9User),
  },
  scripts: {
    webex: cite("Flow", "partial", SRC.wxFlow),
    genesys: cite("Architect flow", "partial", SRC.gcRoute),
    five9: cite("IVR script", "partial", SRC.f9Dnis),
  },
  cvpApps: {
    webex: cite("Flow", "partial", SRC.wxFlow),
    genesys: cite("Architect flow", "partial", SRC.gcRoute),
    five9: cite("IVR script", "partial", SRC.f9Dnis),
  },
  ctiRoutePoints: {
    webex: cite("Entry point", "partial", SRC.wxEntry),
    genesys: cite("Inbound route", "partial", SRC.gcCases),
    five9: cite("DNIS", "partial", SRC.f9Dnis),
  },
  translationRoutes: {
    webex: cite("Manual routing review", "manual", SRC.ciscoRoute),
    genesys: cite("Manual routing review", "manual", SRC.ciscoRoute),
    five9: cite("Manual routing review", "manual", SRC.ciscoRoute),
  },
  peripheralGateways: {
    webex: cite("No cloud equivalent", "manual", SRC.ciscoRoute),
    genesys: cite("No cloud equivalent", "manual", SRC.ciscoRoute),
    five9: cite("No cloud equivalent", "manual", SRC.ciscoRoute),
  },
  integrations: {
    recording: {
      webex: unknown("Recording storage", "partial"),
      genesys: cite("Quality management", "partial", SRC.gcMatrix),
      five9: cite("Recording", "partial", SRC.f9Rec),
    },
    wfm: {
      webex: unknown("Manual workforce review", "manual"),
      genesys: cite("Manual workforce review", "manual", SRC.gcMatrix),
      five9: unknown("Manual workforce review", "manual"),
    },
    e911: {
      webex: unknown("Manual emergency design", "manual"),
      genesys: unknown("Manual emergency design", "manual"),
      five9: unknown("Manual emergency design", "manual"),
    },
    phonebook: {
      webex: unknown("Address book", "partial"),
      genesys: unknown("External contact", "partial"),
      five9: unknown("Address book", "partial"),
    },
    other: {
      webex: unknown("Manual integration review", "manual"),
      genesys: unknown("Manual integration review", "manual"),
      five9: unknown("Manual integration review", "manual"),
    },
  },
};

/** Risk rules. Source is the page that defines the feature, or UNKNOWN. */
export const RISK_RULES = {
  "orphan-call-type": { severity: "medium", source: "UNKNOWN", accessed: SOURCE_ACCESSED },
  "orphan-script": { severity: "medium", source: "UNKNOWN", accessed: SOURCE_ACCESSED },
  "orphan-agent": { severity: "medium", source: "UNKNOWN", accessed: SOURCE_ACCESSED },
  "orphan-skill-group": { severity: "medium", source: "UNKNOWN", accessed: SOURCE_ACCESSED },
  "orphan-precision-queue": { severity: "medium", source: "UNKNOWN", accessed: SOURCE_ACCESSED },
  "orphan-cvp-app": { severity: "medium", source: "UNKNOWN", accessed: SOURCE_ACCESSED },
  "dead-route": { severity: "high", source: SRC.ciscoRoute, accessed: SOURCE_ACCESSED },
  "script-loop": { severity: "high", source: "UNKNOWN", accessed: SOURCE_ACCESSED },
  "icm-dynamic-label": { severity: "high", source: "UNKNOWN", accessed: SOURCE_ACCESSED },
  "precision-queue-steps": { severity: "high", source: SRC.ciscoPq, accessed: SOURCE_ACCESSED },
  "custom-cvp-java": { severity: "high", source: "UNKNOWN", accessed: SOURCE_ACCESSED },
  "translation-route": { severity: "medium", source: SRC.ciscoRoute, accessed: SOURCE_ACCESSED },
  "peripheral-gateway": { severity: "high", source: SRC.ciscoRoute, accessed: SOURCE_ACCESSED },
  "recording-integration": { severity: "medium", source: SRC.f9Rec, accessed: SOURCE_ACCESSED },
  "wfm-integration": { severity: "medium", source: SRC.gcMatrix, accessed: SOURCE_ACCESSED },
  e911: { severity: "high", source: "UNKNOWN", accessed: SOURCE_ACCESSED },
};

export const EFFORT_WEIGHT = { direct: 1, partial: 2, manual: 3 };
export const CUTOVER_WEIGHT = { direct: 1, partial: 2, manual: 4 };
export const SCORE_FORMULA = "effort = (direct count × 1) + (partial count × 2) + (manual count × 3). cutoverRisk = (direct count × 1) + (partial count × 2) + (manual count × 4). Counts are mapped objects in that wave.";

export const WAVE_KINDS = {
  "wave-1": ["callTypes", "dialedNumbers", "skillGroups", "precisionQueues", "ctiRoutePoints"],
  "wave-2": ["agents"],
  "wave-3": ["scripts", "cvpApps"],
  "wave-4": ["translationRoutes", "peripheralGateways", "integrations"],
};

export class MigrationInputError extends Error {
  constructor(message) {
    super(message);
    this.name = "MigrationInputError";
  }
}

const FORBIDDEN_KEYS = new Set(["__proto__", "constructor", "prototype"]);

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function asText(value) {
  if (typeof value === "string") return value;
  if (typeof value === "number" || typeof value === "boolean") return String(value);
  return "";
}

function rejectForbidden(value, label) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) {
    throw new MigrationInputError(`${label} must be an object`);
  }
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) {
    throw new MigrationInputError(`${label} must be a plain object`);
  }
  for (const key of Object.keys(value)) {
    if (FORBIDDEN_KEYS.has(key)) throw new MigrationInputError(`${label} contains forbidden key ${key}`);
  }
}

export function assertExport(doc) {
  rejectForbidden(doc, "export");
  for (const kind of KINDS) {
    if (!Object.hasOwn(doc, kind)) continue;
    const value = doc[kind];
    if (!Array.isArray(value)) throw new MigrationInputError(`${kind} must be an array`);
    if (value.length > 20000) throw new MigrationInputError(`${kind} exceeds 20000 items`);
    for (const item of value) rejectForbidden(item, kind);
  }
  return doc;
}

export function list(doc, kind) {
  const value = doc?.[kind];
  return Array.isArray(value) ? value : [];
}

function idsOf(items) {
  return new Set(items.map((item) => item?.id).filter((id) => id != null));
}

function scriptTargets(doc) {
  const found = new Set();
  for (const script of list(doc, "scripts")) {
    for (const node of asArray(script.nodes)) {
      if (node && typeof node === "object" && node.targetId) found.add(node.targetId);
    }
  }
  return found;
}

export function scriptHasLoop(script) {
  const adj = new Map();
  for (const node of asArray(script?.nodes)) {
    if (node && typeof node === "object") adj.set(node.id, []);
  }
  for (const edge of asArray(script?.edges)) {
    if (!edge || typeof edge !== "object") continue;
    if (!adj.has(edge.from)) adj.set(edge.from, []);
    adj.get(edge.from).push(edge.to);
  }
  const color = new Map();
  function walk(id, stack) {
    if (stack.has(id)) return true;
    if (color.get(id) === 2) return false;
    color.set(id, 1);
    stack.add(id);
    for (const next of adj.get(id) || []) {
      if (walk(next, stack)) return true;
    }
    stack.delete(id);
    color.set(id, 2);
    return false;
  }
  for (const id of adj.keys()) {
    if (color.get(id) !== 2 && walk(id, new Set())) return true;
  }
  return false;
}

export function findOrphans(doc) {
  const orphans = [];
  const callTypes = list(doc, "callTypes");
  const scripts = list(doc, "scripts");
  const skillGroups = list(doc, "skillGroups");
  const skillIds = idsOf(skillGroups);
  const targets = scriptTargets(doc);
  const referencedCallTypes = new Set([
    ...list(doc, "dialedNumbers").map((item) => item.callTypeId),
    ...list(doc, "ctiRoutePoints").map((item) => item.callTypeId),
  ]);
  for (const callType of callTypes) {
    if (!referencedCallTypes.has(callType.id)) {
      orphans.push({
        id: callType.id,
        kind: ORPHAN_KIND.callTypes,
        reason: "No dialed number or route point uses this call type.",
      });
    }
  }
  const referencedScripts = new Set(callTypes.map((item) => item.scriptId).filter(Boolean));
  for (const script of scripts) {
    if (!referencedScripts.has(script.id)) {
      orphans.push({
        id: script.id,
        kind: ORPHAN_KIND.scripts,
        reason: "No call type runs this script.",
      });
    }
  }
  const usedSkills = new Set();
  for (const agent of list(doc, "agents")) {
    const links = asArray(agent.skillGroupIds).filter((id) => skillIds.has(id));
    for (const id of links) usedSkills.add(id);
    if (links.length === 0) {
      orphans.push({
        id: agent.id,
        kind: ORPHAN_KIND.agents,
        reason: "Agent has no skill group that exists in this export.",
      });
    }
  }
  for (const skill of skillGroups) {
    if (!usedSkills.has(skill.id) && !targets.has(skill.id)) {
      orphans.push({
        id: skill.id,
        kind: ORPHAN_KIND.skillGroups,
        reason: "No agent and no script step uses this skill group.",
      });
    }
  }
  for (const queue of list(doc, "precisionQueues")) {
    if (!targets.has(queue.id)) {
      orphans.push({
        id: queue.id,
        kind: ORPHAN_KIND.precisionQueues,
        reason: "No script step uses this precision queue.",
      });
    }
  }
  for (const app of list(doc, "cvpApps")) {
    if (!targets.has(app.id)) {
      orphans.push({
        id: app.id,
        kind: ORPHAN_KIND.cvpApps,
        reason: "No script runs this CVP application.",
      });
    }
  }
  return orphans;
}

export function findDeadRoutes(doc) {
  const callTypes = new Map(list(doc, "callTypes").map((item) => [item.id, item]));
  const scriptIds = idsOf(list(doc, "scripts"));
  const dead = [];
  function check(item, kind, label) {
    const callType = callTypes.get(item.callTypeId);
    if (!callType) {
      dead.push({
        id: item.id,
        kind,
        reason: `${label} points at a call type that is not in the export.`,
      });
      return;
    }
    if (callType.scriptId && !scriptIds.has(callType.scriptId)) {
      dead.push({
        id: item.id,
        kind,
        reason: `${label} reaches a call type whose script is missing.`,
      });
    }
  }
  for (const item of list(doc, "dialedNumbers")) check(item, "dialed-number", "Dialed number");
  for (const item of list(doc, "ctiRoutePoints")) check(item, "cti-route-point", "Route point");
  return dead;
}

export function inventory(doc) {
  assertExport(doc);
  const counts = {};
  let total = 0;
  for (const kind of KINDS) {
    counts[kind] = list(doc, kind).length;
    total += counts[kind];
  }
  return {
    counts,
    total,
    orphans: findOrphans(doc),
    deadRoutes: findDeadRoutes(doc),
  };
}

function lookup(kind, item, target) {
  if (kind === "integrations") {
    const table = MAPPING_TABLE.integrations[item.kind] || MAPPING_TABLE.integrations.other;
    return table[target];
  }
  return MAPPING_TABLE[kind][target];
}

export function mappingCells() {
  const cells = [];
  for (const [kind, value] of Object.entries(MAPPING_TABLE)) {
    if (kind === "integrations") {
      for (const [integration, targets] of Object.entries(value)) {
        for (const [target, cell] of Object.entries(targets)) {
          cells.push({ kind, integration, target, ...cell });
        }
      }
    } else {
      for (const [target, cell] of Object.entries(value)) {
        cells.push({ kind, target, ...cell });
      }
    }
  }
  return cells;
}

export function mapAll(doc, target) {
  assertExport(doc);
  if (!TARGETS.includes(target)) throw new MigrationInputError(`Unknown target ${target}`);
  const deadIds = new Set(findDeadRoutes(doc).map((route) => route.id));
  const rows = [];
  for (const kind of KINDS) {
    for (const item of list(doc, kind)) {
      const pair = lookup(kind, item, target);
      let concept = pair.concept;
      let confidence = pair.confidence;
      const source = pair.source;
      const accessed = pair.accessed;
      let note = "";
      if (kind === "scripts" && asArray(item.nodes).some((node) => node && node.type === "dynamic-label")) {
        confidence = "manual";
        note = "ICM dynamic label. Rebuild the decision by hand.";
      }
      if (kind === "cvpApps" && item.customJava) {
        concept = "Manual IVR rebuild";
        confidence = "manual";
        note = "Custom CVP Java does not move.";
      }
      if (kind === "precisionQueues" && asArray(item.steps).length > 1) {
        note = "Precision-queue steps need a manual routing design.";
      }
      if ((kind === "dialedNumbers" || kind === "ctiRoutePoints") && deadIds.has(item.id)) {
        note = "Dead route. The row stays so the gap is tested.";
      }
      if (!["direct", "partial", "manual"].includes(confidence) || !concept) {
        throw new Error(`Mapping table missed ${kind}:${item.id}`);
      }
      if (!source || !accessed) throw new Error(`Mapping ${kind}:${item.id} has no source`);
      rows.push({
        id: asText(item.id),
        kind,
        name: asText(item.name) || asText(item.id),
        target,
        concept,
        confidence,
        note,
        source,
        accessed,
      });
    }
  }
  return rows;
}

export function assessRisks(doc, inv = inventory(doc)) {
  assertExport(doc);
  const risks = [];
  function add(name, objectId, detail) {
    const rule = RISK_RULES[name];
    if (!rule) throw new Error(`Risk rule ${name} has no source`);
    risks.push({
      id: `${name}:${objectId}`,
      name,
      severity: rule.severity,
      objectId,
      detail,
      source: rule.source,
      accessed: rule.accessed,
    });
  }
  for (const orphan of inv.orphans) {
    add(`orphan-${orphan.kind}`, orphan.id, orphan.reason);
  }
  for (const route of inv.deadRoutes) {
    add("dead-route", route.id, route.reason);
  }
  for (const script of list(doc, "scripts")) {
    if (scriptHasLoop(script)) {
      add("script-loop", script.id, "ICM script contains a cycle.");
    }
    if (asArray(script.nodes).some((node) => node && node.type === "dynamic-label")) {
      add("icm-dynamic-label", script.id, "A dynamic label is computed at runtime.");
    }
  }
  for (const queue of list(doc, "precisionQueues")) {
    if (asArray(queue.steps).length > 1) {
      add("precision-queue-steps", queue.id, "Step logic has no one-step cloud equivalent.");
    }
  }
  for (const app of list(doc, "cvpApps")) {
    if (app.customJava) {
      add("custom-cvp-java", app.id, "Custom CVP Java must be rewritten.");
    }
  }
  for (const route of list(doc, "translationRoutes")) {
    add("translation-route", route.id, "Translation routes need a manual design.");
  }
  for (const gateway of list(doc, "peripheralGateways")) {
    add("peripheral-gateway", gateway.id, "A peripheral gateway does not exist on the cloud target.");
  }
  for (const item of list(doc, "integrations")) {
    if (item.kind === "recording") add("recording-integration", item.id, "Recording must be re-homed.");
    if (item.kind === "wfm") add("wfm-integration", item.id, "Workforce management is a separate project.");
    if (item.kind === "e911") add("e911", item.id, "Emergency calling must be redesigned.");
  }
  for (const point of list(doc, "ctiRoutePoints")) {
    if (point.e911) add("e911", point.id, "Route point is marked for emergency calling.");
  }
  return risks;
}

export function scoreWave(mappings, kinds) {
  const counts = { direct: 0, partial: 0, manual: 0 };
  for (const row of mappings) {
    if (!kinds.includes(row.kind)) continue;
    counts[row.confidence] += 1;
  }
  return {
    counts,
    effort: counts.direct * EFFORT_WEIGHT.direct + counts.partial * EFFORT_WEIGHT.partial + counts.manual * EFFORT_WEIGHT.manual,
    cutoverRisk: counts.direct * CUTOVER_WEIGHT.direct + counts.partial * CUTOVER_WEIGHT.partial + counts.manual * CUTOVER_WEIGHT.manual,
  };
}

function routeLabel(item) {
  return item.digits || item.pattern || item.id;
}

export function buildPlan(doc, mappings, target) {
  assertExport(doc);
  const routes = [
    ...list(doc, "dialedNumbers").map((item) => ({ ...item, routeKind: "dialedNumbers" })),
    ...list(doc, "ctiRoutePoints").map((item) => ({ ...item, routeKind: "ctiRoutePoints" })),
  ];
  const uat = routes.map((route) => {
    const mapping = mappings.find((row) => row.id === route.id && row.kind === route.routeKind);
    const concept = mapping ? mapping.concept : "unmapped";
    const confidence = mapping ? mapping.confidence : "manual";
    return {
      id: `UAT-${route.id}`,
      routeId: route.id,
      given: `Given a synthetic call for ${route.name} on the lab export`,
      when: `When the call arrives on ${routeLabel(route)}`,
      then: `Then ${TARGET_LABEL[target]} ${concept} is the destination and the confidence label is ${confidence}`,
    };
  });
  const waveDefs = [
    { id: "wave-1", name: "Entry and queues", detail: "Move dialed numbers, route points, call types, skill groups, and precision queues." },
    { id: "wave-2", name: "People", detail: "Move agents onto the skills and queues from wave 1." },
    { id: "wave-3", name: "IVR", detail: "Rebuild ICM scripts and CVP menus as target flows. Leave custom Java for a manual pass." },
    { id: "wave-4", name: "Edges", detail: "Review translation routes, gateways, recording, workforce, and emergency calling before any cut." },
  ];
  const waves = waveDefs.map((wave) => ({ ...wave, ...scoreWave(mappings, WAVE_KINDS[wave.id]) }));
  return {
    target,
    targetLabel: TARGET_LABEL[target],
    formula: SCORE_FORMULA,
    waves,
    rollback: "Keep the lab UCCE path in place. If a wave fails, point the lab dialed number back at the previous call type. Do not change a carrier.",
    freezeWindow: "Lab freeze: 30 minutes. Synthetic traffic only. No live callers and no carrier change.",
    uat,
  };
}

export function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

export function escapeCsv(value) {
  let text = String(value).replaceAll('"', '""');
  if (/^[=+\-@]/.test(text)) text = `'${text}`;
  return `"${text}"`;
}

function mermaidToken(prefix, id) {
  const clean = String(id).replace(/[^A-Za-z0-9]/g, "_").slice(0, 36);
  return `${prefix}_${clean || "x"}`;
}

function mermaidLabel(value) {
  return String(value).replace(/["<>#|[\]{}]/g, " ").replace(/\s+/g, " ").trim().slice(0, 42);
}

function pushNode(graph, id, label, column) {
  if (graph.nodes.some((node) => node.id === id)) return;
  graph.nodes.push({ id, label, column });
}

function pushEdge(graph, from, to) {
  const key = `${from}->${to}`;
  if (graph.seen.has(key)) return;
  graph.seen.add(key);
  graph.edges.push({ from, to });
}

export function graphModel(doc, target, mappings) {
  const before = { nodes: [], edges: [], seen: new Set() };
  const callTypes = new Map(list(doc, "callTypes").map((item) => [item.id, item]));
  for (const item of list(doc, "dialedNumbers").slice(0, 8)) {
    const from = mermaidToken("dn", item.id);
    pushNode(before, from, item.name || item.id, 0);
    if (item.callTypeId && callTypes.has(item.callTypeId)) {
      const callType = callTypes.get(item.callTypeId);
      const mid = mermaidToken("ct", callType.id);
      pushNode(before, mid, callType.name || callType.id, 1);
      pushEdge(before, from, mid);
      if (callType.scriptId) {
        const script = mermaidToken("sc", callType.scriptId);
        pushNode(before, script, callType.scriptId, 2);
        pushEdge(before, mid, script);
      }
    }
  }
  for (const script of list(doc, "scripts").slice(0, 4)) {
    const from = mermaidToken("sc", script.id);
    pushNode(before, from, script.name || script.id, 2);
    for (const node of (script.nodes || []).slice(0, 4)) {
      if (!node.targetId) continue;
      const to = mermaidToken("q", node.targetId);
      pushNode(before, to, node.targetId, 3);
      pushEdge(before, from, to);
    }
  }

  const after = { nodes: [], edges: [], seen: new Set() };
  const routes = [
    ...list(doc, "dialedNumbers").slice(0, 6),
    ...list(doc, "ctiRoutePoints").slice(0, 4),
  ];
  for (const route of routes) {
    const mapping = mappings.find((row) => row.id === route.id);
    const from = mermaidToken("in", route.id);
    const concept = mapping ? mapping.concept : "review";
    const to = mermaidToken("out", `${route.id}_${concept}`);
    pushNode(after, from, route.name || route.id, 0);
    pushNode(after, to, concept, 1);
    pushEdge(after, from, to);
  }
  delete before.seen;
  delete after.seen;
  return { before, after, target };
}

export function toMermaid(title, graph) {
  const lines = ["flowchart LR"];
  for (const node of graph.nodes) {
    lines.push(`  ${node.id}["${mermaidLabel(node.label)}"]`);
  }
  for (const edge of graph.edges) lines.push(`  ${edge.from} --> ${edge.to}`);
  if (graph.nodes.length === 0) lines.push(`  empty["${mermaidLabel(title)}"]`);
  return lines.join("\n");
}

export function diagrams(doc, target, mappings) {
  const model = graphModel(doc, target, mappings);
  return {
    model,
    before: toMermaid("Before", model.before),
    after: toMermaid("After", model.after),
  };
}

function markdownTable(rows) {
  const header = "| Id | Kind | Name | Concept | Confidence | Source | Accessed | Note |";
  const rule = "| --- | --- | --- | --- | --- | --- | --- | --- |";
  const body = rows.map((row) => `| ${escapeHtml(row.id)} | ${escapeHtml(row.kind)} | ${escapeHtml(row.name)} | ${escapeHtml(row.concept)} | ${escapeHtml(row.confidence)} | ${escapeHtml(row.source)} | ${escapeHtml(row.accessed)} | ${escapeHtml(row.note)} |`);
  return [header, rule, ...body].join("\n");
}

export function renderMarkdown(result) {
  const { inventory: inv, mappings, risks, plan, log, diagrams: pics, target } = result;
  const lines = [
    "# Migration pack",
    "",
    "LAB. Synthetic data. This pack is a planning aid, not a production change.",
    "",
    `Target: ${escapeHtml(TARGET_LABEL[target])}`,
    "",
    "## Hand-off",
    "",
    ...log.map((row) => `${row.order}. **${escapeHtml(row.agent)}.** ${escapeHtml(row.summary)}`),
    "",
    "## Inventory",
    "",
    `Objects: ${inv.total}. Orphans: ${inv.orphans.length}. Dead routes: ${inv.deadRoutes.length}.`,
    "",
    ...Object.entries(inv.counts).map(([kind, count]) => `- ${kind}: ${count}`),
    "",
    "## Mappings",
    "",
    markdownTable(mappings),
    "",
    "## Risks",
    "",
  ];
  if (risks.length === 0) lines.push("No named risks on this export.");
  for (const risk of risks) {
    lines.push(`- **${escapeHtml(risk.name)}** (${escapeHtml(risk.severity)}) ${escapeHtml(risk.objectId)}: ${escapeHtml(risk.detail)} Source: ${escapeHtml(risk.source)} (${escapeHtml(risk.accessed)}).`);
  }
  lines.push("", "## Cutover", "", escapeHtml(plan.formula), "");
  for (const wave of plan.waves) {
    lines.push(`- **${escapeHtml(wave.name)}.** ${escapeHtml(wave.detail)} Effort ${wave.effort}. Cutover risk ${wave.cutoverRisk}. Direct ${wave.counts.direct}, partial ${wave.counts.partial}, manual ${wave.counts.manual}.`);
  }
  lines.push("", `Rollback: ${escapeHtml(plan.rollback)}`, "", `Freeze: ${escapeHtml(plan.freezeWindow)}`, "", "## UAT", "");
  for (const test of plan.uat) {
    lines.push(`### ${escapeHtml(test.id)}`, "", escapeHtml(test.given), "", escapeHtml(test.when), "", escapeHtml(test.then), "");
  }
  lines.push("## Before", "", "```mermaid", pics.before, "```", "", "## After", "", "```mermaid", pics.after, "```", "");
  return lines.join("\n");
}

export function renderCsv(mappings) {
  const header = ["id", "kind", "name", "target", "concept", "confidence", "source", "accessed", "note"].join(",");
  const rows = mappings.map((row) => [
    row.id, row.kind, row.name, row.target, row.concept, row.confidence, row.source, row.accessed, row.note,
  ].map(escapeCsv).join(","));
  return [header, ...rows].join("\n");
}

export function renderJson(result) {
  return JSON.stringify({
    label: "LAB",
    synthetic: true,
    target: result.target,
    handoff: result.log,
    inventory: result.inventory,
    mappings: result.mappings,
    risks: result.risks,
    plan: result.plan,
    diagrams: { before: result.diagrams.before, after: result.diagrams.after },
  }, null, 2);
}

export function assemble(doc, target, log, inv, mappings, risks, plan) {
  const pics = diagrams(doc, target, mappings);
  const result = { doc, target, log, inventory: inv, mappings, risks, plan, diagrams: pics };
  const markdown = renderMarkdown(result);
  const json = renderJson(result);
  const csv = renderCsv(mappings);
  return {
    ...result,
    pack: { markdown, json, csv },
  };
}

export const AGENT_ORDER = ["inventory", "mapper", "risk", "plan"];

export const HANDLERS = {
  inventory: {
    displayName: "Inventory",
    run(bag) {
      return inventory(bag.export);
    },
    summarize(value) {
      return `${value.total} objects, ${value.orphans.length} orphans, ${value.deadRoutes.length} dead routes`;
    },
  },
  mapper: {
    displayName: "Mapper",
    run(bag) {
      return mapAll(bag.export, bag.target);
    },
    summarize(value) {
      return `${value.length} mappings for ${bagTarget(value)}`;
    },
  },
  risk: {
    displayName: "Risk",
    run(bag) {
      return assessRisks(bag.export, bag.inventory);
    },
    summarize(value) {
      return `${value.length} named risks`;
    },
  },
  plan: {
    displayName: "Plan",
    run(bag) {
      return buildPlan(bag.export, bag.mapper, bag.target);
    },
    summarize(value) {
      return `${value.uat.length} UAT tests, ${value.waves.length} waves`;
    },
  },
};

function bagTarget(rows) {
  return rows[0]?.target || "target";
}

export function validateNetwork(network) {
  if (!network || !Array.isArray(network.tools)) throw new Error("Network has no tools array.");
  const names = network.tools.map((tool) => tool?.name);
  const unique = new Set(names);
  if (unique.size !== names.length) throw new Error("Duplicate agent name.");
  const frontName = network.metadata?.front_agent;
  const front = network.tools.find((tool) => tool.name === frontName);
  if (!front) throw new Error("Front agent is missing.");
  const calls = (front.tools || []).filter((item) => typeof item === "string");
  for (const name of calls) {
    if (!unique.has(name)) throw new Error(`Front agent calls missing agent ${name}.`);
  }
  if (calls.join(",") !== AGENT_ORDER.join(",")) {
    throw new Error(`Agent order must be ${AGENT_ORDER.join(" -> ")}.`);
  }
  return front;
}

/**
 * Runs the published agent network. Order comes from the front agent's tool list.
 */
export function executeNetwork(network, doc, target) {
  assertExport(doc);
  if (!TARGETS.includes(target)) throw new MigrationInputError(`Unknown target ${target}`);
  const front = validateNetwork(network);
  const bag = { export: doc, target };
  const log = [];
  let order = 1;
  for (const name of front.tools) {
    if (typeof name !== "string") throw new Error("Peer URLs are not called by this lab runtime.");
    const handler = HANDLERS[name];
    if (!handler) throw new Error(`No site action for ${name}.`);
    const value = handler.run(bag);
    bag[name] = value;
    log.push({ order, agent: handler.displayName, summary: handler.summarize(value) });
    order += 1;
    if (order > 8) throw new Error("Execution limit reached.");
  }
  return assemble(doc, target, log, bag.inventory, bag.mapper, bag.risk, bag.plan);
}
