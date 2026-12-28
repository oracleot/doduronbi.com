import {createHmac,randomUUID,timingSafeEqual} from "node:crypto";
import {isIP} from "node:net";
import {buildV3Messages,runV3Turn,MAX_MODEL_CALLS} from "./tool-agent-v3.mjs";
import {sectionEntry,parseAnswer} from "./baseline.mjs";
import {guideReply} from "./guide.mjs";
import knowledge from "../../../content/ddt/knowledge.json" with {type:"json"};
import {estimateRequest,receipt,verifyCredits} from "../../../scripts/ddt/tool-meter.mjs";
import {createRedisQuota,QuotaError} from "./preview-quota.mjs";

export const PREVIEW_BRANCH="feat/ddt-baseline-evals";
export const MODEL="openai/gpt-5.4-nano";
export const MAX_BODY_BYTES=16384;
const MAX_MODEL_BYTES=24576;
const GATEWAY="https://ai-gateway.vercel.sh/v1/chat/completions";
const headers={"Cache-Control":"private, no-store, max-age=0","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const send=(status,body)=>new Response(JSON.stringify(body),{status,headers});
export class RequestError extends Error{constructor(code,status){super(code);this.status=status;}}
function liveSettings(env){
  const access=env.DDT_PREVIEW_ACCESS_TOKEN, gatewayKey=env.DDT_PREVIEW_GATEWAY_KEY, token=env.DDT_PREVIEW_REDIS_REST_TOKEN;
  const cap=Number(env.DDT_PREVIEW_CAP_MICRO_USD);
  let origin,redis;
  try{origin=new URL(env.DDT_PREVIEW_ORIGIN);redis=new URL(env.DDT_PREVIEW_REDIS_REST_URL);}catch{return null;}
  if(origin.protocol!=="https:"||!origin.hostname.endsWith(".vercel.app")||origin.username||origin.password||origin.port||origin.pathname!=="/"||origin.search||origin.hash||
     redis.protocol!=="https:"||!redis.hostname.endsWith(".upstash.io")||redis.username||redis.password||redis.port||redis.pathname!=="/"||redis.search||redis.hash||
     typeof access!=="string"||!/^[A-Za-z0-9_-]{32,128}$/.test(access)||typeof gatewayKey!=="string"||!gatewayKey.trim()||
     typeof token!=="string"||!token.trim()||!/^\d{1,7}$/.test(env.DDT_PREVIEW_CAP_MICRO_USD??"")||!Number.isSafeInteger(cap)||cap<1||cap>1000000||env.DDT_PREVIEW_CREDITS_VERIFIED!=="yes")return null;
  return {origin:origin.origin,access,gatewayKey,redisUrl:redis.origin,redisToken:token,capMicros:cap};
}
export function previewMode(env,branch=PREVIEW_BRANCH){
  // No environment flag can enable inference on production or another branch.
  if(env.VERCEL_ENV==="preview"&&env.VERCEL_GIT_COMMIT_REF===branch){
    if(env.DDT_PREVIEW_MODE==="live")return liveSettings(env)?"live":"unavailable";
    if(env.DDT_PREVIEW_MODE==="off")return "static";
    if(env.DDT_PREVIEW_MODE&&env.DDT_PREVIEW_MODE!=="mock")return "unavailable";
    return "mock"; // Safe synthetic preview, never calls external services.
  }
  if(branch===PREVIEW_BRANCH&&env.VERCEL_ENV==="preview"&&env.VERCEL_GIT_COMMIT_REF==="feat/ddt-public-beta")return "mock";
  if(!env.VERCEL_ENV&&env.NODE_ENV==="development"&&env.DDT_PREVIEW_MODE==="mock")return "mock";
  return "static";
}
function allowedOrigin(request,mode,env,settings){
  const supplied=request.headers.get("origin");
  if(!supplied)return false;
  if(mode==="live")return supplied===settings.origin;
  let u;try{u=new URL(request.url);}catch{return false;}
  if(supplied===u.origin)return true;
  // Next's runtime may expose a different forwarded URL; only the exact
  // Vercel deployment/branch-host supplied by Vercel is allowed for mock.
  return env.VERCEL_ENV==="preview"&&[env.VERCEL_URL,env.VERCEL_BRANCH_URL].filter(x=>typeof x==="string"&&/^[a-z0-9.-]+\.vercel\.app$/i.test(x)).some(x=>supplied==="https://"+x);
}
export function authorized(request,secret){
  const header=request.headers.get("authorization")??"";
  if(!header.startsWith("Bearer ")||header.length>135)return false;
  const submitted=Buffer.from(header.slice(7)),expected=Buffer.from(secret);
  return submitted.length===expected.length&&timingSafeEqual(submitted,expected);
}
export function visitorHash(request,secret){
  // Use the Vercel-provided overwritten header, never a client session ID.
  // No address is persisted or included in a response.
  const address=(request.headers.get("x-vercel-forwarded-for")??"").trim();
  if(!isIP(address))throw new RequestError("unavailable",503);
  return createHmac("sha256",secret).update(address).digest("hex");
}
export async function bodyInput(request){
  const contentType=request.headers.get("content-type")??"";
  if(contentType.split(";")[0].trim().toLowerCase()!=="application/json")throw new RequestError("invalid-request",415);
  const n=request.headers.get("content-length");
  if(n!==null&&(!/^\d+$/.test(n)||Number(n)>MAX_BODY_BYTES))throw new RequestError("request-too-large",413);
  if(!request.body)throw new RequestError("invalid-request",400);
  const reader=request.body.getReader();
  let total=0;const parts=[];
  try{
    for(;;){const {value,done}=await reader.read();if(done)break;total+=value.byteLength;if(total>MAX_BODY_BYTES){await reader.cancel();throw new RequestError("request-too-large",413);}parts.push(value);}
  }finally{reader.releaseLock();}
  let input;try{input=JSON.parse(new TextDecoder("utf-8",{fatal:true}).decode(Buffer.concat(parts)));}catch{throw new RequestError("invalid-request",400);}
  if(!input||Array.isArray(input)||typeof input!=="object"||Object.keys(input).sort().join(",")!=="engagement,history,question,section"||!Array.isArray(input.history)||
      input.history.some(m=>!m||Array.isArray(m)||Object.keys(m).sort().join(",")!=="content,role"))throw new RequestError("invalid-request",400);
  try{buildV3Messages(input);}catch{throw new RequestError("invalid-request",400);}
  return input;
}
// Preserve the evaluated answer shape. The client renders validated IDs as
// explicit visitor-controlled links, never as executable navigation.
export function present(output){return parseAnswer(JSON.stringify(output));}
function mockModel(input){
  return async()=>{
    const pinned=sectionEntry(input.section);
    const guide=guideReply(input.question,input.section,knowledge);
    const matching=guide.link?knowledge.entries.find(e=>e.href===guide.link.href):null;
    const selected=matching&&input.engagement!=="explain"?matching:pinned;
    return {choices:[{message:{content:JSON.stringify({answer:"Preview simulation (no model call). "+selected.text,sourceIds:[selected.id],navigationIds:[]})}}]};
  };
}
export function liveCompletion({settings,quota,fetchImpl,gatewayOptions={},model=MODEL}){
  let calls=0;
  const guardedFetch=(...args)=>fetchImpl(args[0],{...args[1],redirect:"error",cache:"no-store"});
  return async original=>{
    const payload={...original,...gatewayOptions};
    if(calls>=MAX_MODEL_CALLS||payload.model!==model||Buffer.byteLength(JSON.stringify(payload))>MAX_MODEL_BYTES)throw new RequestError("unavailable",503);
    const estimate=Math.ceil(estimateRequest(payload,model)*1e6);
    if(!calls)await verifyCredits({key:settings.gatewayKey,ceiling:settings.capMicros/1e6,fetchImpl:guardedFetch});
    const owner=randomUUID();
    // Durable atomic reserve BEFORE provider I/O. No retry, no refund.
    // On transport, receipt or settlement error, pending stays locked.
    await quota.reserve(estimate,owner);
    calls++;
    const response=await guardedFetch(GATEWAY,{method:"POST",headers:{Authorization:"Bearer "+settings.gatewayKey,"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(15000)});
    if(!response.ok)throw new RequestError("unavailable",503);
    const result=await response.json();
    if(result.model!==model)throw new RequestError("unavailable",503);
    const billed=Math.ceil(receipt(result.usage)*1e6);
    if(billed>estimate)throw new RequestError("unavailable",503);
    await quota.settle(billed,owner);
    return result;
  };
}
export function createPreviewHandler({
  env=process.env,fetchImpl=fetch,quotaFactory=createRedisQuota,
  branch=PREVIEW_BRANCH,runTurn=runV3Turn,simulation=mockModel,gatewayOptions={},validate=()=>{}
}={}){
  return {
    get(){return send(200,{mode:previewMode(env,branch)});},
    async post(request){
      const mode=previewMode(env,branch);
      if(mode==="static")return send(404,{error:"not-available"});
      if(mode==="unavailable")return send(503,{error:"unavailable"});
      const settings=mode==="live"?liveSettings(env):null;
      if(!allowedOrigin(request,mode,env,settings))return send(403,{error:"forbidden"});
      if(mode==="live"&&!authorized(request,settings.access))return send(401,{error:"preview-access-required"});
      try{
        const input=await bodyInput(request);
        validate(input);
        if(mode==="mock"){
          const result=await runTurn(input,MODEL,simulation(input));
          return send(200,{mode:"mock",output:present(result.output)});
        }
        const visitor=visitorHash(request,settings.access);
        const quota=quotaFactory({url:settings.redisUrl,token:settings.redisToken,capMicros:settings.capMicros,fetchImpl});
        await quota.admit(visitor); // Includes local model-free turns.
        const result=await runTurn(input,MODEL,liveCompletion({settings,quota,fetchImpl,gatewayOptions}));
        return send(200,{mode:"live",output:present(result.output)});
      }catch(e){
        if(e instanceof RequestError)return send(e.status,{error:e.message});
        if(e instanceof QuotaError&&e.message==="rate-limited")return send(429,{error:"rate-limited"});
        if(e instanceof QuotaError&&e.message==="budget-exhausted")return send(429,{error:"budget-exhausted"});
        // No raw exception, prompt, provider error, IP, API key or logs.
        // Fail closed instead of silently answering with the static guide.
        return send(503,{error:"unavailable"});
      }
    }
  };
}
