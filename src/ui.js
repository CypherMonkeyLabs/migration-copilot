/** DOM renderer. Text is assigned with textContent so names cannot run as markup. */

function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text != null) node.textContent = text;
  return node;
}

function clear(node) {
  while (node.firstChild) node.removeChild(node.firstChild);
}

function columnName(index) {
  return ["Entry", "Call type", "Script", "Queue"][index] || "Step";
}

function drawGraph(host, graph, title) {
  clear(host);
  host.append(el("h3", "graph-title", title));
  const columns = new Map();
  for (const node of graph.nodes) {
    const key = node.column;
    if (!columns.has(key)) columns.set(key, []);
    columns.get(key).push(node);
  }
  const board = el("div", "board");
  const sorted = [...columns.keys()].sort((a, b) => a - b);
  for (const key of sorted) {
    const column = el("div", "column");
    column.append(el("p", "column-label", key === 0 && title.startsWith("After") ? "Route" : (key === 1 && title.startsWith("After") ? "Target concept" : columnName(key))));
    for (const node of columns.get(key)) {
      const button = el("button", "node", node.label);
      button.type = "button";
      button.dataset.node = node.id;
      column.append(button);
    }
    board.append(column);
  }
  if (graph.nodes.length === 0) board.append(el("p", "empty", "Nothing to draw."));
  host.append(board);
  const links = el("ul", "links");
  for (const edge of graph.edges) {
    const from = graph.nodes.find((node) => node.id === edge.from);
    const to = graph.nodes.find((node) => node.id === edge.to);
    links.append(el("li", "link", `${from?.label || edge.from} → ${to?.label || edge.to}`));
  }
  host.append(links);
  host.append(el("p", "node-detail", "Select a box to see its label."));
}

export function renderReport(root, result) {
  clear(root);
  const handoff = el("ul", "handoff");
  for (const row of result.log) {
    handoff.append(el("li", "handoff-row", `${row.order}. ${row.agent}: ${row.summary}`));
  }
  const inventory = el("section", "panel");
  inventory.append(el("h2", null, "Inventory"));
  inventory.append(el("p", "stat", `${result.inventory.total} objects · ${result.inventory.orphans.length} orphans · ${result.inventory.deadRoutes.length} dead routes`));
  const counts = el("ul", "counts");
  for (const [kind, count] of Object.entries(result.inventory.counts)) {
    counts.append(el("li", null, `${kind}: ${count}`));
  }
  inventory.append(counts);
  if (result.inventory.orphans.length) {
    inventory.append(el("h3", null, "Orphans"));
    const list = el("ul", "findings");
    for (const item of result.inventory.orphans) list.append(el("li", null, `${item.kind} ${item.id}: ${item.reason}`));
    inventory.append(list);
  }
  if (result.inventory.deadRoutes.length) {
    inventory.append(el("h3", null, "Dead routes"));
    const list = el("ul", "findings");
    for (const item of result.inventory.deadRoutes) list.append(el("li", null, `${item.kind} ${item.id}: ${item.reason}`));
    inventory.append(list);
  }

  const map = el("section", "panel");
  map.append(el("h2", null, "Mappings"));
  const table = el("table", "grid");
  const head = el("tr");
  for (const label of ["Id", "Kind", "Name", "Concept", "Confidence", "Source"]) {
    head.append(el("th", null, label));
  }
  const thead = el("thead");
  thead.append(head);
  table.append(thead);
  const body = el("tbody");
  for (const row of result.mappings) {
    const tr = el("tr");
    tr.append(el("td", null, row.id));
    tr.append(el("td", null, row.kind));
    tr.append(el("td", null, row.name));
    tr.append(el("td", null, row.concept));
    const confidence = el("td");
    confidence.append(el("span", `badge ${row.confidence}`, row.confidence));
    tr.append(confidence);
    tr.append(el("td", "source", `${row.source} (${row.accessed})`));
    body.append(tr);
  }
  table.append(body);
  map.append(table);

  const riskPanel = el("section", "panel");
  riskPanel.append(el("h2", null, "Risks"));
  if (result.risks.length === 0) riskPanel.append(el("p", null, "No named risks on this export."));
  const riskList = el("ul", "findings");
  for (const risk of result.risks) {
    riskList.append(el("li", null, `${risk.name} (${risk.severity}) ${risk.objectId}: ${risk.detail} Source: ${risk.source} (${risk.accessed}).`));
  }
  riskPanel.append(riskList);

  const plan = el("section", "panel");
  plan.append(el("h2", null, "Plan"));
  plan.append(el("p", "formula", result.plan.formula));
  for (const wave of result.plan.waves) {
    plan.append(el("p", null, `${wave.name}. ${wave.detail} Effort ${wave.effort}. Cutover risk ${wave.cutoverRisk}. Direct ${wave.counts.direct}, partial ${wave.counts.partial}, manual ${wave.counts.manual}.`));
  }
  plan.append(el("p", null, `Rollback. ${result.plan.rollback}`));
  plan.append(el("p", null, `Freeze. ${result.plan.freezeWindow}`));
  plan.append(el("h3", null, `UAT · ${result.plan.uat.length} tests`));
  for (const test of result.plan.uat) {
    const block = el("article", "uat");
    block.append(el("h4", null, test.id));
    block.append(el("p", null, test.given));
    block.append(el("p", null, test.when));
    block.append(el("p", null, test.then));
    plan.append(block);
  }

  const diagram = el("section", "panel");
  diagram.append(el("h2", null, "Routing diagram"));
  const switcher = el("div", "switcher");
  const beforeBtn = el("button", "is-on", "Before");
  const afterBtn = el("button", null, "After");
  beforeBtn.type = "button";
  afterBtn.type = "button";
  switcher.append(beforeBtn, afterBtn);
  diagram.append(switcher);
  const canvas = el("div", "canvas");
  const source = el("pre", "mermaid");
  diagram.append(canvas, el("p", "hint", "Mermaid source"), source);
  canvas.addEventListener("click", (event) => {
    const button = event.target.closest("button.node");
    if (!button) return;
    for (const item of canvas.querySelectorAll("button.node")) item.classList.remove("is-on");
    button.classList.add("is-on");
    const detail = canvas.querySelector(".node-detail");
    if (detail) detail.textContent = button.textContent;
  });
  function show(which) {
    const graph = which === "before" ? result.diagrams.model.before : result.diagrams.model.after;
    const text = which === "before" ? result.diagrams.before : result.diagrams.after;
    const title = which === "before" ? "Before · UCCE" : `After · ${result.plan.targetLabel}`;
    drawGraph(canvas, graph, title);
    source.textContent = text;
    beforeBtn.classList.toggle("is-on", which === "before");
    afterBtn.classList.toggle("is-on", which === "after");
  }
  beforeBtn.addEventListener("click", () => show("before"));
  afterBtn.addEventListener("click", () => show("after"));
  show("before");

  root.append(el("h2", "section-label", "Hand-off"), handoff, inventory, map, riskPanel, plan, diagram);
}

export function renderError(root, error) {
  clear(root);
  root.append(el("p", "error", error instanceof Error ? error.message : String(error)));
}
