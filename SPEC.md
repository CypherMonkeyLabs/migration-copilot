# Agent-network requirements

Checked on 9 December 2026 (Arizona time) against the public challenge pages and the public specification.

## Sources

- Challenge overview: https://cognizant-agenticweb.devpost.com/ (fetched 9 December 2026). Deadline on that page: 11 January 2027, 8:00am Pacific.
- Official rules: https://cognizant-agenticweb.devpost.com/rules (fetched 9 December 2026). Submission period: 11 November 2026, 8:00pm Pacific, through 11 January 2027, 8:00am Pacific. The rules point implementers at https://github.com/cognizant-ai-labs/agentic-web
- Minimum viable specification: https://github.com/cognizant-ai-labs/agentic-web/blob/main/docs/worldwide_agentic_web_mvp_spec.md — MVP Profile 0.3, 18 November 2026, Cognizant AI Lab. Fetched 9 December 2026.

This lab is not a contest entry. Nothing here was submitted.

## What the public pages require

The overview and the rules ask a public site to include:

1. A publicly readable `.json` file that describes an agent network and its capabilities.
2. A runtime file that can run that network in the browser.
3. An interface so a person or another agent can use the network.
4. An optional place to configure a model and a key.
5. The network should be able to act on its own site. Talking to other agent sites is optional.

The specification (profile 0.3) is more precise:

- Publish `agent-manifest.json` with at least one network that has `name`, `front_man`, and `hocon`.
- Publish a resolved, data-only network. JSON is an allowed serialization of the Neuro SAN shape. The sample in section 2.2 uses `tools[]` with `name`, `function.description`, `instructions`, and `tools`. Section 2.1 also asks for invocation schemas. Includes and environment substitution must already be resolved.
- Publish `links.json` for peer names. An empty map is valid.
- Say which peer origins may be contacted (`peer_policy` in this lab's manifest).
- Run the graph in JavaScript in a normal browser. Validate the network before any model call. Bound execution. Fail closed.
- Inference is pluggable. A site may ship a default that needs no visitor key. Bring-your-own-key is optional. A key must never be written into the manifest, the network, or a trace.
- Same-origin files do not need CORS. Cross-origin public files do. This lab is one origin.
- An A2A agent card at `.well-known/agent-card.json` is optional. The spec says the reference loader does not consume it.

## How the four agents conform

| Requirement | File |
| --- | --- |
| Manifest | `agent-manifest.json` (`front_man`: `copilot`, `hocon`: `./migration-copilot.network.json`) |
| Network | `migration-copilot.network.json` |
| Peer links | `links.json` (empty) |
| Runtime | `runtime/runtime.js` |
| Interface | `index.html` |
| Short card | `agent-card.json` (lab index, not a claim of A2A conformance) |

The network's front agent is `copilot`. It calls `inventory`, `mapper`, `risk`, and `plan` in that order. Each of those tools has a name, a description, a JSON Schema, instructions, and an empty downstream tool list. Private-context allow lists are empty.

The runtime refuses a model key (`inference.byok` must stay false) and refuses any peer origin or peer link. It validates the tool order before it runs. Each agent is a same-origin site action implemented in `src/engine.js`. There is no coded-tool bundle and no outbound call.

The page has a target picker and a file picker. It does not have a key field. The manifest records that choice so a reader can see the inference policy without guessing.

## Loader check

The reference checker is public in https://github.com/cognizant-ai-labs/agentic-web at commit 349b090563e414c23acffd620d690e30dfa60952. The command is `skills/agentify-website/scripts/build_network.mjs --check`. On 9 December 2026 it exited 0 against `migration-copilot.hocon`, `agent-manifest.json`, and `migration-copilot.network.json`. The output is in `EVIDENCE.md`. One warning remains: this lab does not turn on the cruse block.

`llm_config.model_name` is the label `lab-local`. `llm_router.byok_router` is the relative label `./lab-router`. Neither is a key, and `runtime/runtime.js` does not fetch them. `inference.byok` stays false.

The A2A card is `.well-known/agent-card.json`. Tag v1.0.1 of a2aproject/A2A does not commit `specification/json/a2a.json` (the folder README says that file is a build artifact). The ajv schema in `test/a2a-agent-card.schema.json` is transcribed from `specification/a2a.proto` at that tag. UNKNOWN: a byte-for-byte match to the unpublished generated schema.

The interface URL is `https://example.com/lab/migration-copilot`. The proto requires an absolute URL. This lab has no hosted endpoint, so the value is a placeholder. The page does not request it.

## Still unknown

The kernel validator does not execute the four agents. This lab's run remains the local dispatcher. A model key is not stored and is not sent.
