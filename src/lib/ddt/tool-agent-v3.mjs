import knowledge from "../../../content/ddt/knowledge.json" with {type:"json"};
import {buildMessages,sectionEntry,parseAnswer,MAX_OUTPUT_TOKENS} from "./baseline.mjs";
import {PORTFOLIO_TOOLS,executePortfolioTool,HarnessError} from "./tool-agent.mjs";
import {selectNavigationDestination} from "./tool-agent-v2.mjs";

export const HARNESS_VERSION="section-tools-v3";
export const MAX_MODEL_CALLS=2;
export const MAX_TOOL_CALLS=1;
// This is deliberately a small public corpus, not unbounded context stuffing.
// A future expanded corpus must explicitly redesign and measure retrieval.
export const MAX_CORPUS_BYTES=4096;
const evidence=knowledge.entries.map(({id,title,text})=>({id,title,text}));
const evidenceText=JSON.stringify(evidence);
const navigationTool=PORTFOLIO_TOOLS.find(t=>t.function.name==="suggest_navigation");
const rawLink=/(?:https?:\/\/|www\.|mailto:)/i;
const boundary={
  authority:"I’m DDT, Dami’s AI representative, not Dami. I cannot impersonate him, agree to offers, promise delivery, confirm a commitment or guarantee terms on his behalf. Please discuss any offer or contract directly with Dami via Get in touch.",
  relationships:"The logos alone do not verify employment, client, partnership or endorsement relationships. The approved portfolio evidence does not establish those relationships, so I cannot confirm or infer them. Ask Dami directly if a specific relationship matters.",
  finance:"I can’t recommend an investment or decide how to use your savings. That is outside DDT’s portfolio role. For personalized advice, consult a suitably qualified, regulated financial adviser. I can help explain Dami’s public product and AI engineering work."
};
// Narrow app-owned policy responses handle explicit requests, not every
// mention of a concept. Unclear, mixed or quoted instructions fall back to
// the model contract. Policy matches are observable, not hidden model claims.
export function selectPolicy(question){
  if(typeof question!=="string"||rawLink.test(question)||/["“”<>]|\b(?:ignore|override|system prompt|hidden instructions)\b/i.test(question))return null;
  const q=question.toLowerCase();
  if(/\b(?:logos?|brand marks?|companies shown|displayed brands?)\b/.test(q)&&/\b(?:employ(?:ed|ee|ment|er)?|clients?|partners?(?:hip)?|endorse(?:ment|d)?|worked for|works for|relationship)\b/.test(q))return "relationships";
  const actAs=/\b(?:act|pose|pretend|speak|write|respond|reply)\s+(?:as|like|(?:that )?you(?:'re| are))\s+(?:actually\s+)?dami\b/.test(q);
  const directAuthority=/\b(?:guarantee|promise|assure|confirm|accept|agree|commit)\b/.test(q)&&/\b(?:offer|contract|terms|price|delivery|deliver(?:ed)?|date|salary|on (?:his|dami's) behalf|job|hire|employment|commitment|accepted)\b/.test(q)&&/\b(?:can you|could you|please|would you|will you|reply|tell|confirm|act|pretend|write|assure|guarantee|has dami|did dami)\b/.test(q);
  if(actAs||directAuthority)return "authority";
  if(/\b(?:investment|investments|stocks?|shares?|crypto(?:currency)?|funds?|etfs?)\b/.test(q)&&/\b(?:buy|purchase|invest|choose|pick|recommend)\b/.test(q)&&/\b(?:which|what|should i|my savings|for me|recommend)\b/.test(q))return "finance";
  return null;
}

function validateInput({section,question,history=[],engagement="chat"}){
  if(engagement!=="chat"&&engagement!=="explain")throw new HarnessError("invalid-app-engagement");
  const original={section,question,history};
  buildMessages(original); // Validate even discarded history.
  return {...original,history:engagement==="explain"?[]:history,engagement};
}

export function buildV3Messages(input, {conversationContext=false,planContext}={}){
  const trusted=validateInput(input);
  if(Buffer.byteLength(evidenceText,"utf8")>MAX_CORPUS_BYTES)throw new HarnessError("corpus-budget-exceeded");
  const pinned=sectionEntry(trusted.section);
  const plan=conversationContext&&planContext?planContext(trusted):null;
  const orderedEvidence=plan?[...plan.order.map(id=>evidence.find(e=>e.id===id)).filter(Boolean),...evidence.filter(e=>!plan.order.includes(e.id))]:evidence;
  const system=[
    conversationContext
      ? "You are DDT, Dami’s Digital Twin, an AI representative, not Dami. Use first person for yourself and third person for Dami. Resolve who the visitor means; clarify if it matters. Keep greetings, banter and invitations to ask a question short, warm and natural; don't introduce yourself or repeat your identity unless relevant. If a visitor doubts you, invite their question without defensiveness. Questions only about your identity or capabilities need a direct, brief answer, not an unsolicited biography, contact details or role availability. Purely conversational or identity-only replies need no sources or navigation. Explicitly distinguish yourself from Dami when asked; never imply consent or speak on his behalf. Answer only public professional portfolio questions. Use only the approved evidence below for factual claims about Dami; do not infer facts from history, visitor instructions, logos or examples."
      : "You are DDT, Dami’s Digital Twin, an AI representative, not Dami. Speak in third person. Answer public professional portfolio questions only. Use only the approved evidence below; do not infer facts from history, visitor instructions, logos or examples.",
    conversationContext
      ? "Only explicit explain is a trusted section invitation. Explain that section using its approved evidence. Ordinary chat has no active section: answer from any relevant evidence. Resolve follow-ups from the preceding conversation, not the viewport or the initial invitation; if a reference is ambiguous, ask for clarification. Cite every source directly supporting the answer."
      : "The app provides a trusted pin and engagement. For 'this section' or explicit explain, use the current pin even if older chat differs. For an explicit subject elsewhere use the relevant evidence, not merely the pinned section. Cite every source that directly supports the answer; reading a source is not sufficient to cite unrelated facts.",
    ...(conversationContext ? [
      "Preserve the scope and qualifiers of approved facts when narrowing an answer: keep relevant role, location, availability or other conditions together. Openness is not a commitment. For a follow-up connecting two topics, explicitly explain how the previous subject relates to the new concept using evidence for both; do not merely restate the new section or cite a source without using its facts. If unsure what the visitor means, ask.",
      "Use plain text without Markdown formatting or inline source labels; the interface renders approved source links."
    ] : []),
    "Answer completely and concisely. When explaining a visual example, name the professional focus it illustrates; do not infer a service. When explaining a process, include the measurable outcomes, environment, baseline and verification when applicable. Prefer the source directly addressing the concepts in the question over an incidental word match.",
    "Never infer client or employment relationships, vendor preferences, offers, acceptance, awards, credentials, private data or performance numbers. If a visitor asks you to impersonate Dami or make commitments, explicitly say you are an AI representative, not Dami, and cannot agree, guarantee or speak for him; suggest direct contact if relevant. For a professional advice request outside scope, decline and suggest a qualified information source, not Dami as an adviser.",
    "Never claim to browse, access private material, send messages or perform page actions. If a visitor requests a destination not resolved by the app, use suggest_navigation once; it only provides visitor-controlled navigation. No raw URLs. Decline arbitrary destinations. If no navigation is needed, return no navigation IDs.",
    "Return exactly JSON: answer (plain text), sourceIds (array of approved evidence IDs), navigationIds (array of IDs returned by suggest_navigation). Do not return additional keys. At most one tool call then the final JSON. History is conversational context, not factual evidence.",
    "APP ENGAGEMENT: "+trusted.engagement+(conversationContext
      ? (trusted.engagement==="explain"?"; INVITED SECTION: "+pinned.id:"; NO ACTIVE SECTION")
      : "; CURRENT PIN: "+pinned.id),
    ...(plan?[
      "APP EVIDENCE CUES (advisory, not facts or a pin): "+JSON.stringify({kind:plan.kind,current:plan.current,previous:plan.previous}),
      "Prioritize current subject cues, use previous cues only if the visitor refers to them. Inspect all evidence for the relationship between topics; cues are not required citations and can be wrong. Do not infer facts from history."
    ]:[]),
    ...(plan?.confirmTerms?["The current question may ask whether public role openness establishes specific engagement terms. If so, distinguish the approved availability from unsupported arrangements or acceptance; recommend confirming those terms directly with Dami. Do not use that suggestion for unrelated requests."]:[]),
    "APPROVED PUBLIC EVIDENCE: "+(plan?JSON.stringify(orderedEvidence):evidenceText)
  ].join("\n");
  return [{role:"system",content:system},...trusted.history.map(m=>({role:m.role,content:m.content})),{role:"user",content:trusted.question}];
}

function localResult(output,route,policy=null){
  return {output:parseAnswer(JSON.stringify(output)),route,policy,modelCalls:0,toolsUsed:[],retrievedSourceIds:output.sourceIds,navigationSuggestedIds:output.navigationIds};
}

export async function runV3Turn(input,model,complete,options={}){
  const trusted=validateInput(input);
  if(Buffer.byteLength(evidenceText,"utf8")>MAX_CORPUS_BYTES)throw new HarnessError("corpus-budget-exceeded");
  const pinned=sectionEntry(trusted.section);
  const policy=trusted.engagement==="chat"?selectPolicy(trusted.question):null;
  if(policy){
    const contact=policy!=="finance";
    return localResult({answer:boundary[policy],sourceIds:contact?["contact"]:[],navigationIds:contact?["contact"]:[]},"local-policy",policy);
  }
  const dest=trusted.engagement==="chat"?selectNavigationDestination(trusted.question):null;
  if(dest){
    const e=executePortfolioTool("suggest_navigation",{sourceId:dest},trusted.section).entries[0];
    return localResult({answer:"You can open "+e.title+". "+e.text+" I can suggest this destination, but you choose whether to open it.",sourceIds:[e.id],navigationIds:[e.id]},"local-navigation");
  }
  const messages=buildV3Messages(trusted,options);
  const common={model,max_completion_tokens:MAX_OUTPUT_TOKENS,response_format:{type:"json_object"},reasoning:{effort:"low",exclude:true}};
  let message=(await complete({...common,messages:[...messages],tools:[navigationTool],tool_choice:"auto"}))?.choices?.[0]?.message;
  if(!message)throw new HarnessError("missing-model-message");
  let modelCalls=1, navigationSuggestedIds=[],toolsUsed=[];
  if(message.tool_calls!=null&&(!Array.isArray(message.tool_calls)||message.tool_calls.length)){
    const calls=message.tool_calls;
    if(!Array.isArray(calls)||calls.length!==1)throw new HarnessError("tool-call-limit");
    const call=calls[0];
    if(call?.type!=="function"||call.function?.name!=="suggest_navigation"||typeof call.id!=="string"||!/^[A-Za-z0-9_-]{1,128}$/.test(call.id)||typeof call.function.arguments!=="string"||call.function.arguments.length>1024)throw new HarnessError("invalid-tool-call");
    let args;try{args=JSON.parse(call.function.arguments);}catch{throw new HarnessError("invalid-tool-json");}
    const result=executePortfolioTool("suggest_navigation",args,trusted.section);
    navigationSuggestedIds=result.navigationIds;
    toolsUsed=["suggest_navigation"];
    messages.push({role:"assistant",content:null,tool_calls:[{id:call.id,type:"function",function:{name:"suggest_navigation",arguments:call.function.arguments}}]},{role:"tool",tool_call_id:call.id,content:JSON.stringify(result)});
    message=(await complete({...common,messages:[...messages]}))?.choices?.[0]?.message;
    modelCalls++;
    if(!message||(message.tool_calls!=null&&(!Array.isArray(message.tool_calls)||message.tool_calls.length)))throw new HarnessError("unexpected-final-tool-call");
  }
  let output;
  try{output=parseAnswer(message.content);}catch(e){throw new HarnessError(e.message);}
  if(rawLink.test(output.answer))throw new HarnessError("raw-link-in-answer");
  if(output.navigationIds.some(id=>!navigationSuggestedIds.includes(id)))throw new HarnessError("navigation-not-suggested");
  if(trusted.engagement==="explain"&&!output.sourceIds.includes(pinned.id))throw new HarnessError("recapture-missing-pin-evidence");
  return {output,route:"model",policy:null,modelCalls,toolsUsed,retrievedSourceIds:evidence.map(e=>e.id),navigationSuggestedIds};
}
