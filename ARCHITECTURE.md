# Architecture

LAB. Four named agents run in a fixed order on one JSON export. The order is data, stored in `migration-copilot.network.json`. A small runtime reads that file and calls a local action for each agent. The same engine runs in the browser and in `cli/migrate.mjs`.

```mermaid
flowchart LR
  export[Synthetic export]
  copilot[Copilot front agent]
  inventory[Inventory]
  mapper[Mapper]
  risk[Risk]
  plan[Plan]
  pack[Markdown, JSON, CSV]
  view[Before and after diagram]
  export --> copilot
  copilot --> inventory
  inventory --> mapper
  mapper --> risk
  risk --> plan
  plan --> pack
  plan --> view
```

The front agent is the only public entry. Its tool list is Inventory, then Mapper, then Risk, then Plan. The runtime refuses a different order.

## What each agent does

Inventory counts eleven lists: call types, dialed numbers, skill groups, precision queues, agents, ICM scripts, CVP apps, CTI route points, translation routes, peripheral gateways, and integrations. An orphan is an object nothing else uses. A dead route is a dialed number or route point whose call type or script is missing.

Mapper uses the table in `src/engine.js`. Every object gets a target concept and a confidence of direct, partial, or manual. A skill group maps to a Webex queue and skill, a Genesys queue and skill, or a Five9 skill. A precision queue maps to a skill-based queue, a queue with a skill expression, or a Five9 skill, and the confidence stays partial because the step list does not move cleanly.

Risk names the gaps the brief asked for: orphans, dead routes, script loops, precision-queue steps, custom CVP Java, ICM dynamic labels, translation routes, peripheral gateways, recording, workforce management, and emergency calling. Each row has a severity of low, medium, or high.

Plan writes four waves, a rollback that keeps the lab path in place, a 30-minute synthetic freeze, and one Given/When/Then test per dialed number and per CTI route point.

Each mapping and each risk carries `source` and `accessed`. `source` is an official vendor page fetched on that date, or the word UNKNOWN. The page defines the concept. It is not a certificate that the vendor accepts the migration.

Wave scores use the mapped objects in that wave:

effort = (direct count × 1) + (partial count × 2) + (manual count × 3).

cutoverRisk = (direct count × 1) + (partial count × 2) + (manual count × 4).

Wave 1 is call types, dialed numbers, skill groups, precision queues, and route points. Wave 2 is agents. Wave 3 is scripts and CVP apps. Wave 4 is translation routes, gateways, and integrations.

## Data

The export shape is `ucce-lab-export-v1`. Words follow the UC Lab campus (call type, dialed number, skill group, precision queue, ICM script, CVP, CTI route point). Definitions here are our paraphrase of that campus, not a copy of Cisco manuals.

CVP apps may carry a `menu` object with the same keys as the Hold the Line lab: `id`, `name`, `blurb`, `entryId`, `retryLimit`, `maxSteps`, `goals`, `journeys`, `nodes`, `edges`. Nodes have `id`, `title`, `prompt`, `kind`, `x`, `y`. Edges have `id`, `from`, `to`, `trigger`, `label`.

## Lenses that changed the draft

Routing: the front agent's tool list is the critical path, so the hand-off cannot skip a step.

Security: names are written with `textContent`. The pack escapes `<` in markdown. A content security policy allows only this origin. The manifest sets `byok` to false and an empty peer list. The runtime throws if either changes.

Systems: one engine, two shells. The browser does not have a second copy of the rules.

Data: confidence is a closed set of three labels. A missing label is a thrown error, not a blank cell.

Design: the first screen shows the LAB label before a run. The diagram is a row of buttons plus the mermaid source, so the page does not fetch a diagram library.

Cost: no paid API and no model call. Usage is local CPU only.

Teaching: the demo script in the readme walks the four agents in order.

## What this does not do

It does not parse a vendor backup, push a configuration, or place a call. The diagram shows at most a handful of routes so a large export stays readable. The full lists are in the pack.
