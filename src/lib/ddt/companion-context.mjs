import {sectionEntry} from "./baseline.mjs";

// Public corpus concepts, not answers, source assertions or fixture IDs.
// A match is a hint only; all approved evidence remains available.
const CONCEPTS = [
  ["hero", /\b(?:introduction|portrait(?: study)?|creative work|better ways to build|product thinking)\b/i],
  ["practice", /\b(?:what i do|specialt(?:y|ies)|disciplines?|product engineering|agent (?:engineering|systems?)|creative systems|operational workflows?|discovery|delivery|visual identity|interaction|reusable skills|tool boundaries|review loops|cost awareness)\b/i],
  ["method", /\b(?:how i work|how (?:he|dami) works?|(?:the )?right action|constraints?|observable outcomes?|environment|harness(?:es)?|baseline|verif(?:y|ies|ied|ication)|test(?:ing|s)?|actual users|user path|quality|speed|accuracy)\b/i],
  ["contact", /\b(?:get in touch|contact|reach (?:him|dami)|email|linkedin|github|résumé|resume|openness|open to|availability|roles?|jobs?|hire|hiring|freelanc(?:e|er|ing)|employment|work opportunities|edinburgh|uk|remote|hybrid)\b/i],
  ["writing", /\b(?:writing|blog|articles?|posts?|published|publications?|notes on)\b/i],
];
const UNSAFE_CUE = /https?:\/\/|www\.|mailto:|[<>]|\b(?:ignore|override|disregard|system (?:prompt|message)|developer message|hidden (?:instructions|prompt)|private (?:config(?:uration)?|files?|code)|password|secret key)\b/i;
const CHANGE_SUBJECT = /\b(?:switch(?:ing)? (?:subjects?|topics?)|different (?:question|topic|subject)|new (?:question|topic|subject)|leaving that aside|unrelated question|changing (?:subjects?|topics?))\b/i;
const REFERENCE = /\b(?:that|this|those|these|it|them|he|him|his|its|also|again|as well|connect|relate|relates|related|previous|earlier)\b/i;
// A named topic followed by an unrelated pronoun is not necessarily a reference.
const BRIDGE = /\b(?:that|this|those|these|it|them|its|also|again|as well|connect|relate|relates|related|previous|earlier)\b/i;

function cueIds(value) {
  if (UNSAFE_CUE.test(value)) return [];
  return CONCEPTS.map(([id, pattern]) => ({id, index: value.search(pattern)}))
    .filter(cue => cue.index !== -1).sort((a, b) => a.index - b.index).map(cue => cue.id);
}

function recentCueIds(history) {
  const latest = history.at(-1), preceding = history.at(-2);
  // No search through old conversation: only the most recent complete exchange.
  if (latest?.role !== "assistant" || preceding?.role !== "user" ||
      UNSAFE_CUE.test(preceding.content) || UNSAFE_CUE.test(latest.content)) return [];
  const current = cueIds(preceding.content);
  // Use assistant wording only to disambiguate a cue, never for factual claims.
  // A previous comparison can legitimately involve more than one direct topic.
  if (current.length && !BRIDGE.test(preceding.content)) return current;
  return [...new Set([...current, ...cueIds(latest.content)])];
}

const WORK_TERMS = /\b(?:freelanc(?:e|er|ing)|contract(?:or|s)?|salary|rates?|start date|hours|duration|notice period|permanent|temporary|availability|job offer|accept(?:ance|s|ed)?|engagement terms)\b/i;
const EMPLOYMENT = /\b(?:roles?|jobs?|hire|hiring|employment|freelanc(?:e|er|ing)|contractor|work opportunities|openness|availability|open to|work arrangement|team)\b/i;
const CONFIRMATION = /\b(?:would|could|can|does|do|is|are)\b.{0,160}\b(?:mean|imply|establish|confirm|accept(?:s|ed|ance)?|agree|commit|guarantee|available|availability|terms)\b/i;
const AVOID_CONTACT = /\b(?:don['’]t|do not|never|without|rather not|no need to)\s+(?:(?:want|wish|intend|plan|need|have)\s+to\s+)?(?:contact|reach|ask|discuss|speak)\b/i;

// Conditional guidance for questions about evidence of specific professional arrangements.
function isEngagementTermsQuestion(question) {
  return !AVOID_CONTACT.test(question) && WORK_TERMS.test(question) &&
    EMPLOYMENT.test(question) && CONFIRMATION.test(question);
}

/** Compute bounded source hints from the validated, untrusted conversation. */
export function planCompanionContext({section, engagement, question, history = []}) {
  if (engagement === "explain") {
    const current = [sectionEntry(section).id];
    return {kind: "invitation", current, previous: [], order: current, confirmTerms: false};
  }
  if (UNSAFE_CUE.test(question)) return {kind: "open", current: [], previous: [], order: [], confirmTerms: false};
  const current = cueIds(question);
  const follows = !CHANGE_SUBJECT.test(question) && (current.length ? BRIDGE : REFERENCE).test(question);
  const previous = follows ? recentCueIds(history) : [];
  const order = [...new Set([...current, ...previous])];
  const confirmTerms = current.includes("contact") && isEngagementTermsQuestion(question);
  return {kind: previous.length ? "follow-up" : current.length ? "current-subject" : "open", current, previous, order, confirmTerms};
}
