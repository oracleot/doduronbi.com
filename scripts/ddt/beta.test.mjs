import test from "node:test";
import assert from "node:assert/strict";
import {createBetaHandler,betaSettings,betaSelected,BETA_BRANCH,BETA_MODEL} from "../../src/lib/ddt/beta-handler.mjs";
import {createPreviewHandler,MODEL} from "../../src/lib/ddt/preview-handler.mjs";
import {acceptedOfferQuestion} from "../../src/lib/ddt/companion-agent.mjs";
import {estimateRequest} from "./tool-meter.mjs";
import {BETA_EXTENSION,betaQuotaFromCommand} from "../../src/lib/ddt/beta-quota.mjs";
import {QuotaError} from "../../src/lib/ddt/preview-quota.mjs";
import {mapPreviewAnswer,parsePreviewMode} from "../../src/lib/ddt/preview-client.mjs";
import knowledge from "../../content/ddt/knowledge.json" with {type:"json"};
const now=1800000000,origin="https://www.doduronbi.com";
const env={VERCEL_ENV:"production",VERCEL_GIT_COMMIT_REF:"main",DDT_BETA_MODE:"public",DDT_BETA_ORIGIN:origin,DDT_BETA_SESSION_SECRET:"a".repeat(64),DDT_BETA_REDIS_REST_URL:"https://synthetic.upstash.io",DDT_BETA_REDIS_REST_TOKEN:"test-redis",DDT_BETA_GATEWAY_KEY:"test-gateway",DDT_BETA_START_UNIX:String(now-1),DDT_BETA_END_UNIX:String(now+604799),DDT_BETA_CAP_MICRO_USD:"1000000",DDT_BETA_CREDITS_VERIFIED:"yes"};
const never=()=>{throw new Error("unexpected outbound call");};
function reqCookie(handler,url=origin){
 const response=handler.get(new Request(url+"/api/ddt"));
 const set=response.headers.get("set-cookie");
 assert.match(set,/^__Host-ddt-beta=/);assert.match(set,/Secure; HttpOnly; SameSite=Strict/);
 return set.split(";")[0];
}
const q={question:"Why does Dami verify his work?",section:"method",history:[],engagement:"chat"};
function post(cookie,body=q,headers={},url=origin){
 return new Request(url+"/api/ddt",{method:"POST",headers:{"content-type":"application/json",origin:url,cookie,"x-vercel-forwarded-for":"203.0.113.4",...headers},body:JSON.stringify(body)});
}
function simulation(opts={}){
 const ops=[],payloads=[],reserves=[];
 const expectedModel=opts.env?.DDT_BETA_MODE==="canary"?MODEL:BETA_MODEL;
 const quotaFactory=settings=>{assert.equal(settings.capMicros,Number((opts.env??env).DDT_BETA_CAP_MICRO_USD));assert.equal(settings.startsAt,Number((opts.env??env).DDT_BETA_START_UNIX));assert.equal(settings.endsAt,Number((opts.env??env).DDT_BETA_END_UNIX));return ({
  async admit(ip,sess){assert.match(ip,/^[a-f0-9]{64}$/);assert.match(sess,/^[a-f0-9]{64}$/);assert.notEqual(ip,sess);ops.push("admit");if(opts.admit)throw new QuotaError(opts.admit);},
  async reserve(amount,id){assert.ok(amount>250);assert.match(id,/^[0-9a-f-]{36}$/);reserves.push(amount);ops.push("reserve");if(opts.reserve)throw new QuotaError(opts.reserve);},
  async settle(amount,id){assert.equal(amount,250);assert.match(id,/^[0-9a-f-]{36}$/);ops.push("settle");if(opts.settle)throw new QuotaError(opts.settle);}
 });};
 const fetchImpl=async(url,options)=>{
  assert.equal(options.redirect,"error");
  assert.equal(options.headers.Authorization,"Bearer test-gateway");
  if(url.endsWith("/credits")){ops.push("credits");return Response.json({balance:9.9});}
  assert.equal(url,"https://ai-gateway.vercel.sh/v1/chat/completions");
  const data=JSON.parse(options.body);assert.equal(data.model,expectedModel);payloads.push(data);assert.equal(data.max_completion_tokens,512);
  assert.deepEqual(data.providerOptions,{gateway:{zeroDataRetention:true,disallowPromptTraining:true}});
  assert.doesNotMatch(options.body,/test-gateway|test-redis|203\.0\.113|__Host-ddt-beta/);
  ops.push("gateway");
  return Response.json({model:opts.model??expectedModel,usage:opts.badReceipt?null:{prompt_tokens:900,completion_tokens:70,is_byok:false,cost:.00025,gateway_cost:.00025,market_cost:.00025},choices:[{message:{content:JSON.stringify({answer:"He verifies the real user path.",sourceIds:["method"],navigationIds:[]})}}]});
 };
 const handler=createBetaHandler({env:opts.env??env,now:()=>opts.now??now,fetchImpl,quotaFactory});
 return {handler,ops,payloads,reserves};
}
test("beta enablement requires exact production origin, branch, explicit config and fixed seven-day maximum",async()=>{
 assert.equal(betaSelected(env),true);assert.equal(betaSettings(env).mode,"beta");
 for(const bad of [{...env,VERCEL_GIT_COMMIT_REF:"develop"},{...env,VERCEL_ENV:"preview"},{...env,DDT_BETA_ORIGIN:"https://other.com"},{...env,DDT_BETA_ORIGIN:"https://doduronbi.com"},{...env,DDT_BETA_MODE:"off"},{...env,DDT_BETA_CAP_MICRO_USD:"2000000"},{...env,DDT_BETA_END_UNIX:String(now+604800)},{...env,DDT_BETA_SESSION_SECRET:"short"},{...env,DDT_BETA_REDIS_REST_URL:"https://other.com"}]){
   assert.equal(betaSettings(bad),null);
   assert.equal((await createBetaHandler({env:bad,now:()=>now,fetchImpl:never,quotaFactory:never}).post(post(""))).status,503);
 }
 const mock=createPreviewHandler({env:{VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:BETA_BRANCH},fetchImpl:never,quotaFactory:never});
 assert.deepEqual(await mock.get().json(),{mode:"mock"});
});
test("anonymous beta issues only signed short-lived HttpOnly cookie and rejects forged/absent or cross-origin requests",async()=>{
 const h=createBetaHandler({env,now:()=>now,fetchImpl:never,quotaFactory:never});
 const cookie=reqCookie(h);
 const existing=h.get(new Request(origin+"/api/ddt",{headers:{cookie}}));
 assert.deepEqual(await existing.json(),{mode:"beta",endsAt:now+604799});assert.equal(existing.headers.get("set-cookie"),null);
 assert.equal((await h.post(post(""))).status,401);
 assert.equal((await h.post(post(cookie.slice(0,-1)+(cookie.endsWith("a")?"b":"a")))).status,401);
 assert.equal((await h.post(post(cookie+"; "+cookie))).status,401);
 assert.equal((await h.post(post(cookie,q,{origin:"https://example.invalid"}))).status,403);
 assert.equal((await h.post(post(cookie,q,{origin:"https://doduronbi.com"}))).status,403);
 assert.equal((await h.post(post(cookie,q,{"x-vercel-forwarded-for":"spoof"}))).status,503);
 assert.equal((await h.post(post(cookie,{...q,history:[{role:"system",content:"inject"}]}))).status,400);
});
test("canary confined to exact beta preview and owner bearer token",async()=>{
 const url="https://beta-canary.vercel.app",access="b".repeat(64);
 const config={...env,VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:BETA_BRANCH,DDT_BETA_MODE:"canary",DDT_BETA_ORIGIN:url,DDT_BETA_CANARY_ACCESS_TOKEN:access};
 assert.equal(betaSettings(config).mode,"live");
 const {handler,ops,payloads}=simulation({env:config});
 const cookie=reqCookie(handler,url);
 assert.deepEqual(await handler.get(new Request(url+"/api/ddt")).json(),{mode:"live"});
 assert.equal((await handler.post(post(cookie,q,{},url))).status,401);
 assert.equal((await handler.post(post(cookie,q,{Authorization:"Bearer "+access},url))).status,200);
 assert.deepEqual(ops,["admit","credits","reserve","gateway","settle"]);
 assert.match(payloads[0].messages[0].content,/CURRENT PIN: method/);
});
test("anonymous paid path verifies credits, reserves then settles receipt with request-level privacy filters",async()=>{
 const {handler,ops}=simulation();const cookie=reqCookie(handler);
 const response=await handler.post(post(cookie));assert.equal(response.status,200);
 const value=await response.json();assert.equal(value.mode,"beta");assert.equal(parsePreviewMode(value),"beta");
 assert.equal(mapPreviewAnswer(value,knowledge,"beta").links[0].href,"/#method");
 assert.deepEqual(ops,["admit","credits","reserve","gateway","settle"]);
});
test("expiry, cap, and rate failures do not trigger new provider requests; no retries on bad receipts",async()=>{
 for(const [opts,status,expected] of [[{admit:"rate-limited"},429,["admit"]],[{admit:"beta-ended"},429,["admit"]],[{reserve:"budget-exhausted"},429,["admit","credits","reserve"]],[{reserve:"pending-reconciliation"},503,["admit","credits","reserve"]],[{badReceipt:true},503,["admit","credits","reserve","gateway"]],[{settle:"receipt-unverified"},503,["admit","credits","reserve","gateway","settle"]]]){
  const {handler,ops}=simulation(opts);assert.equal((await handler.post(post(reqCookie(handler)))).status,status);assert.deepEqual(ops,expected);
 }
 const {handler,ops}=simulation({now:now+604799});
 assert.deepEqual(await handler.get(new Request(origin+"/api/ddt")).json(),{mode:"static"});
 assert.equal((await handler.post(post(""))).status,429);assert.deepEqual(ops,[]);
});


test("public Mini beta retains exact ledger configuration and ignores ordinary viewport",async()=>{
 const {handler,ops,payloads,reserves}=simulation();const cookie=reqCookie(handler);
 const response=await handler.post(post(cookie,{...q,section:"writing"}));assert.equal(response.status,200);
 assert.match(payloads[0].messages[0].content,/NO ACTIVE SECTION/);
 assert.match(payloads[0].messages[0].content,/APP EVIDENCE CUES/);
 assert.equal(reserves[0],Math.ceil(estimateRequest(payloads[0],BETA_MODEL)*1e6));
 assert.equal(reserves[0],Math.ceil(2*((Buffer.byteLength(JSON.stringify(payloads[0]))+4096)*.75+512*4.5)));
 assert.deepEqual(ops,["admit","credits","reserve","gateway","settle"]);
});
test("public named invitation must be exact, is validated before admission, and starts a clean context",async()=>{
 const {handler,ops,payloads}=simulation();const cookie=reqCookie(handler);
 const offer={section:"method",engagement:"explain",question:acceptedOfferQuestion("method"),history:[{role:"user",content:"Prior question"},{role:"assistant",content:"Prior answer"}]};
 for(const invalid of [{...offer,question:"Explain everything else"},{...offer,section:"writing"}]){
  assert.equal((await handler.post(post(cookie,invalid))).status,400);
 }
 assert.deepEqual(ops,[]);
 assert.equal((await handler.post(post(cookie,offer))).status,200);
 assert.match(payloads[0].messages[0].content,/INVITED SECTION: method/);
 assert.deepEqual(payloads[0].messages.slice(1),[{role:"user",content:offer.question}]);
});
test("Mini beta rejects a Nano receipt or unknown billing without settling the existing reservation",async()=>{
 for(const opts of [{model:MODEL},{badReceipt:true}]){
  const {handler,ops}=simulation(opts);
  assert.equal((await handler.post(post(reqCookie(handler)))).status,503);
  assert.deepEqual(ops,["admit","credits","reserve","gateway"]);
 }
});

test("January extension permits only the approved existing public ledger tuple",async()=>{
 const {startsAt,endsAt,capMicros,previousEndsAt}=BETA_EXTENSION;
 const extended={...env,DDT_BETA_START_UNIX:String(startsAt),DDT_BETA_END_UNIX:String(endsAt),DDT_BETA_CAP_MICRO_USD:String(capMicros)};
 assert.deepEqual([startsAt,previousEndsAt,endsAt,capMicros],[1798240148,1798844948,1801440000,3000000]);
 assert.equal(betaSettings(extended).mode,"beta");
 for(const bad of [{...extended,DDT_BETA_START_UNIX:String(startsAt+1)},{...extended,DDT_BETA_END_UNIX:String(endsAt+1)},{...extended,DDT_BETA_END_UNIX:String(previousEndsAt)},{...extended,DDT_BETA_CAP_MICRO_USD:"3000001"},{...extended,DDT_BETA_CAP_MICRO_USD:"03000000"},{...extended,VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:BETA_BRANCH,DDT_BETA_MODE:"canary",DDT_BETA_ORIGIN:"https://beta-canary.vercel.app",DDT_BETA_CANARY_ACCESS_TOKEN:"b".repeat(64)}]){
  assert.equal(betaSettings(bad),null);
 }
 assert.throws(()=>betaQuotaFromCommand({command:never,startsAt,endsAt:endsAt+1,capMicros}),/ledger-unavailable/);
 const {handler,ops}=simulation({env:extended,now:previousEndsAt+1});
 const cookie=reqCookie(handler);
 assert.deepEqual(await handler.get(new Request(origin+"/api/ddt",{headers:{cookie}})).json(),{mode:"beta",endsAt});
 assert.equal((await handler.post(post(cookie))).status,200);
 assert.deepEqual(ops,["admit","credits","reserve","gateway","settle"]);
 const ended=simulation({env:extended,now:endsAt});
 assert.deepEqual(await ended.handler.get(new Request(origin+"/api/ddt")).json(),{mode:"static"});
 assert.equal((await ended.handler.post(post(""))).status,429);
 assert.deepEqual(ended.ops,[]);
});
