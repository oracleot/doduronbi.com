import {createHmac,randomBytes,timingSafeEqual} from "node:crypto";
import {runV3Turn} from "./tool-agent-v3.mjs";
import {runCompanionTurn,acceptedOfferQuestion} from "./companion-agent.mjs";
import {MODEL,RequestError,bodyInput,present,liveCompletion,visitorHash,authorized} from "./preview-handler.mjs";
import {createBetaQuota,BETA_CAP_MICROS} from "./beta-quota.mjs";
import {QuotaError} from "./preview-quota.mjs";

export const BETA_MODEL="openai/gpt-5.4-mini";
export const BETA_BRANCH="feat/ddt-public-beta";
// The apex redirects (308) to www on the Vercel production domain.
const PROD_ORIGIN="https://www.doduronbi.com";
const COOKIE="__Host-ddt-beta";
const VALID_SECRET=/^[A-Za-z0-9_-]{32,128}$/;
const BASE_HEADERS={"Cache-Control":"private, no-store, max-age=0","Content-Type":"application/json; charset=utf-8","X-Content-Type-Options":"nosniff","Referrer-Policy":"no-referrer"};
const send=(status,value,extra={})=>new Response(JSON.stringify(value),{status,headers:{...BASE_HEADERS,...extra}});
const seconds=()=>Math.floor(Date.now()/1000);
function exactURL(raw,suffix){
  try{const u=new URL(raw);if(u.protocol==="https:"&&u.hostname.endsWith(suffix)&&!u.username&&!u.password&&!u.port&&u.pathname==="/"&&!u.search&&!u.hash)return u.origin;}catch{}
  return null;
}
export function betaSettings(env){
  const production=env.VERCEL_ENV==="production"&&env.VERCEL_GIT_COMMIT_REF==="main"&&env.DDT_BETA_MODE==="public";
  const canary=env.VERCEL_ENV==="preview"&&env.VERCEL_GIT_COMMIT_REF===BETA_BRANCH&&env.DDT_BETA_MODE==="canary";
  if(!production&&!canary)return null;
  const origin=production?(env.DDT_BETA_ORIGIN===PROD_ORIGIN?PROD_ORIGIN:null):exactURL(env.DDT_BETA_ORIGIN,".vercel.app");
  const secret=env.DDT_BETA_SESSION_SECRET,access=env.DDT_BETA_CANARY_ACCESS_TOKEN;
  const redisUrl=exactURL(env.DDT_BETA_REDIS_REST_URL,".upstash.io");
  const redisToken=env.DDT_BETA_REDIS_REST_TOKEN,gatewayKey=env.DDT_BETA_GATEWAY_KEY;
  const startsAt=Number(env.DDT_BETA_START_UNIX),endsAt=Number(env.DDT_BETA_END_UNIX);
  const capMicros=Number(env.DDT_BETA_CAP_MICRO_USD);
  if(!origin||!redisUrl||!VALID_SECRET.test(secret??"")||(canary&&(!VALID_SECRET.test(access??"")||access===secret))||
    typeof redisToken!=="string"||!redisToken.trim()||typeof gatewayKey!=="string"||!gatewayKey.trim()||
    !/^\d{10}$/.test(env.DDT_BETA_START_UNIX??"")||!/^\d{10}$/.test(env.DDT_BETA_END_UNIX??"")||
    !Number.isSafeInteger(startsAt)||!Number.isSafeInteger(endsAt)||startsAt>=endsAt||endsAt-startsAt>604800||
    capMicros!==BETA_CAP_MICROS||env.DDT_BETA_CAP_MICRO_USD!=="1000000"||env.DDT_BETA_CREDITS_VERIFIED!=="yes")return null;
  return {mode:production?"beta":"live",secret,access,origin,redisUrl,redisToken,gatewayKey,startsAt,endsAt,capMicros};
}
function digest(secret,domain,value){return createHmac("sha256",secret).update(domain+"\0"+value).digest("hex");}
function session(request,settings,now){
  const cookie=(request.headers.get("cookie")??"").split(";").map(x=>x.trim()).filter(x=>x.startsWith(COOKIE+"="));
  if(cookie.length!==1)return null;
  const value=cookie[0].slice(COOKIE.length+1);
  if(!/^[a-f0-9]{64}\.[0-9]{10}\.[a-f0-9]{64}$/.test(value))return null;
  const [id,exp,sig]=value.split(".");
  if(Number(exp)<=now||Number(exp)>settings.endsAt)return null;
  const expected=digest(settings.secret,"session",id+"."+exp);
  if(!timingSafeEqual(Buffer.from(sig),Buffer.from(expected)))return null;
  return digest(settings.secret,"rate-session",id);
}
function issuedCookie(settings,now){
  const id=randomBytes(32).toString("hex");
  const exp=String(Math.min(settings.endsAt,now+86400));
  const signature=digest(settings.secret,"session",id+"."+exp);
  return COOKIE+"="+id+"."+exp+"."+signature+"; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age="+(Number(exp)-now);
}
export function createBetaHandler({env=process.env,fetchImpl=fetch,quotaFactory=createBetaQuota,now=seconds}={}){
  // Only called for explicit beta configuration on exactly the approved
  // production branch or canary preview. Any invalid configuration fails closed.
  const settings=betaSettings(env);
  const active=()=>settings&&now()>=settings.startsAt&&now()<settings.endsAt;
  return {
    get(request){
      if(!settings)return send(503,{mode:"unavailable"});
      if(!active())return send(200,{mode:"static"});
      const cookie=session(request,settings,now())?{}:{"Set-Cookie":issuedCookie(settings,now())};
      return send(200,{mode:settings.mode,...(settings.mode==="beta"?{endsAt:settings.endsAt}:{})},cookie);
    },
    async post(request){
      if(!settings)return send(503,{error:"unavailable"});
      if(!active())return send(429,{error:"beta-ended"});
      if(request.headers.get("origin")!==settings.origin)return send(403,{error:"forbidden"});
      if(settings.mode==="live"&&!authorized(request,settings.access))return send(401,{error:"preview-access-required"});
      const visitorSession=session(request,settings,now());
      if(!visitorSession)return send(401,{error:"beta-session-required"});
      try{
        const visitor=visitorHash(request,"beta-ip:"+settings.secret);
        const input=await bodyInput(request);
        const publicCompanion=settings.mode==="beta";
        if(publicCompanion&&input.engagement==="explain"&&input.question!==acceptedOfferQuestion(input.section))throw new RequestError("invalid-request",400);
        const quota=quotaFactory({url:settings.redisUrl,token:settings.redisToken,capMicros:settings.capMicros,startsAt:settings.startsAt,endsAt:settings.endsAt,fetchImpl});
        await quota.admit(visitor,visitorSession);
        // Explicit request-level privacy restrictions; no provider-run external
        // tools, no BYOK, no app transcript persistence. Do not silently relax.
        const gatewayOptions={providerOptions:{gateway:{zeroDataRetention:true,disallowPromptTraining:true}}};
        const model=publicCompanion?BETA_MODEL:MODEL;
        const runTurn=publicCompanion?runCompanionTurn:runV3Turn;
        const result=await runTurn(input,model,liveCompletion({settings,quota,fetchImpl,gatewayOptions,model}));
        return send(200,{mode:settings.mode,output:present(result.output)});
      }catch(e){
        if(e instanceof RequestError)return send(e.status,{error:e.message});
        if(e instanceof QuotaError&&["rate-limited","budget-exhausted","beta-ended"].includes(e.message))return send(429,{error:e.message});
        return send(503,{error:"unavailable"});
      }
    }
  };
}
export function betaSelected(env){
  return (env.VERCEL_ENV==="production"&&env.VERCEL_GIT_COMMIT_REF==="main"&&env.DDT_BETA_MODE==="public")||
    (env.VERCEL_ENV==="preview"&&env.VERCEL_GIT_COMMIT_REF===BETA_BRANCH&&env.DDT_BETA_MODE==="canary");
}

