import { companionReply } from "./companion-mock.mjs";
import { parsePreviewMode } from "./preview-client.mjs";

export function companionEndpoint(publicBeta) {
  return publicBeta ? "/api/ddt" : "/api/ddt/companion";
}

export function companionClientMode(value, publicBeta) {
  const mode = parsePreviewMode(value);
  return publicBeta
    ? (mode === "beta" || mode === "static" ? mode : "unavailable")
    : (mode === "beta" ? "unavailable" : mode);
}

export function betaTerminalError(status, code) {
  return status === 429 && (code === "budget-exhausted" || code === "beta-ended");
}

export function betaClientError(status, code) {
  if (code === "beta-ended" && status === 429) return "The live beta has ended. Your question was not retried. You can now ask the static portfolio guide.";
  if (code === "budget-exhausted" && status === 429) return "The beta model budget has been used. Your question was not retried. You can now ask the static portfolio guide.";
  if (code === "rate-limited" && status === 429) return "DDT has reached its rate limit. Please wait before asking another question.";
  if (code === "beta-session-required" && status === 401) return "The beta session expired. Your question was not retried. Please try again later or refresh the page.";
  if (status === 413) return "That message and conversation are too long. Start a new chat or shorten your message.";
  return "DDT could not answer. Nothing was automatically retried. Please try again later.";
}

/** @param {string} question @param {{entries: {section:string,text:string,href:string,title:string}[]}} knowledge @param {string|null} section */
export function staticCompanionReply(question, knowledge, section = null) {
  const reply = companionReply(question, knowledge, section);
  if (!reply.links.length) return {
    text: "Live AI is unavailable. This static portfolio guide can answer the suggested questions using Dami’s approved portfolio information.",
    links: []
  };
  return { text: "Static guide: " + reply.text, links: reply.links };
}
