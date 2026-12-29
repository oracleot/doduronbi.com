/** A deliberately limited, local-only interaction simulator, not a model. */
const signals = [
  ["top", /\b(?:who is dami|introduction|portrait|about dami)\b/i],
  ["practice", /\b(?:what does dami do|what can dami do|product engineering|agent engineering|creative systems|specialt(?:y|ies)|skills)\b/i],
  ["method", /\b(?:how does he work|how does dami work|workflow|harness|test(?:ing|s)?|review loops?|evaluat(?:e|ion|ions)|verify|verification)\b/i],
  ["contact", /\b(?:contact|email|linkedin|résumé|resume|hire|roles?|get in touch)\b/i],
  ["writing", /\b(?:writing|articles?|blog|written)\b/i],
];

export const companionPrompts = [
  "What does Dami do?",
  "How does he work?",
  "How can I contact Dami?",
];

/** @param {string} question @param {{entries: {section:string,text:string,href:string,title:string}[]}} knowledge @param {string|null} section */
export function companionReply(question, knowledge, section = null) {
  const ids = section ? [section] : signals.filter(([, pattern]) => pattern.test(question)).map(([id]) => id);
  const entries = knowledge.entries.filter(entry => ids.includes(entry.section));
  if (!entries.length) {
    return {
      text: "This prototype uses predefined portfolio information, not a live model. Try a suggested question to explore the experience.",
      links: [],
    };
  }
  return {
    text: entries.map(entry => entry.text).join("\n\n"),
    links: entries.map(({ href, title }) => ({ href, title })),
  };
}
