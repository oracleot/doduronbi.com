import knowledge from "../../../content/ddt/knowledge.json" with {type:"json"};
import {sectionEntry} from "./baseline.mjs";
import {runV3Turn} from "./tool-agent-v3.mjs";
import {companionReply} from "./companion-mock.mjs";
import {planCompanionContext} from "./companion-context.mjs";

export const COMPANION_HARNESS_VERSION = "companion-context-v3";

/** The invitation is explicit app metadata; ordinary chat ignores section metadata. */
export function acceptedOfferQuestion(section) {
  return `Explain “${sectionEntry(section).title}”`;
}

export async function runCompanionTurn(input, model, complete) {
  let contextCues = null;
  const outcome = await runV3Turn(
    {...input, section: input.engagement === "explain" ? input.section : "top",
      question: input.engagement === "explain" ? acceptedOfferQuestion(input.section) : input.question},
    model, complete, {conversationContext: true, planContext: trusted => (contextCues = planCompanionContext(trusted))}
  );
  return {...outcome, contextCues};
}

/** Simulation is deliberately limited. Never present it as model-quality evidence. */
export function companionSimulation(input) {
  return async () => {
    const result = companionReply(input.question, knowledge, input.engagement === "explain" ? input.section : null);
    const sourceIds = result.links.map(link => knowledge.entries.find(entry => entry.href === link.href).id);
    return {choices: [{message: {content: JSON.stringify({
      answer: result.text, sourceIds, navigationIds: []
    })}}]};
  };
}
