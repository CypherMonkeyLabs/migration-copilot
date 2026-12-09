/**
 * Browser runtime for the published agent network.
 * Loads only same-origin JSON. Does not call a model or a peer site.
 */
import { executeNetwork, validateNetwork } from "../src/engine.js";

export function readPolicy(manifest, links) {
  const network = manifest?.networks?.[0];
  if (!network?.name || !network?.front_man || !network?.hocon) {
    throw new Error("agent-manifest.json is missing name, front_man, or hocon.");
  }
  if (manifest?.inference?.byok === true) {
    throw new Error("This lab does not accept a model key.");
  }
  // llm_router labels exist for the challenge checker. This runtime does not fetch them.
  const origins = manifest?.peer_policy?.allow_origins;
  if (Array.isArray(origins) && origins.length > 0) {
    throw new Error("This lab does not call peer origins.");
  }
  if (links && links.networks && Object.keys(links.networks[network.name] || {}).length > 0) {
    throw new Error("This lab does not resolve peer links.");
  }
  return network;
}

export function runMigration(network, doc, target) {
  validateNetwork(network);
  return executeNetwork(network, doc, target);
}
