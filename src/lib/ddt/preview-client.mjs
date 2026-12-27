import {parseAnswer} from "./baseline.mjs";
export const UI_MODES=["static","mock","live","beta","unavailable"];
export function parsePreviewMode(value){return UI_MODES.includes(value?.mode)?value.mode:"unavailable";}
export function mapPreviewAnswer(value,knowledge,expectedMode){
  if((expectedMode!=="mock"&&expectedMode!=="live"&&expectedMode!=="beta")||value?.mode!==expectedMode)throw new Error("preview-mode-changed");
  const output=parseAnswer(JSON.stringify(value.output));
  const ids=[...new Set([...output.navigationIds,...output.sourceIds])];
  const links=ids.map(id=>{
    const e=knowledge.entries.find(x=>x.id===id);
    if(!e||!/^\/(?:#[a-z]+|writing)$/.test(e.href))throw new Error("invalid-destination");
    return {href:e.href,title:e.title,kind:output.navigationIds.includes(id)?"navigation":"source"};
  });
  return {text:output.answer,links,navigationNotice:output.navigationIds.length?"Navigation is a suggestion only. You choose whether to open it.":undefined};
}
export function previewErrorMessage(status,code){
  if(status===401&&code==="beta-session-required")return "DDT has lost the beta session. Reopen the chat and try again.";
  if(status===401)return "The preview access code was not accepted. Check it and send again.";
  if(status===429&&code==="rate-limited")return "DDT has reached the preview rate limit. Please wait a minute before sending another message.";
  if(status===429&&code==="budget-exhausted")return "The preview’s allocated model budget has been used. Live answers are paused until the owner reviews it.";
  if(status===413)return "That message and conversation are too long. Start a new chat or shorten your message.";
  return "Live or simulated preview answers are currently unavailable. Nothing was automatically retried. Please try again later.";
}
