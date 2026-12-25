import test from "node:test";
import assert from "node:assert/strict";
import {createPreviewHandler,previewMode,PREVIEW_BRANCH,MODEL,MAX_BODY_BYTES} from "../../src/lib/ddt/preview-handler.mjs";
import {QuotaError,createRedisQuota,quotaFromCommand,LEDGER_KEY} from "../../src/lib/ddt/preview-quota.mjs";
import {mapPreviewAnswer,parsePreviewMode,previewErrorMessage} from "../../src/lib/ddt/preview-client.mjs";
import knowledge from "../../content/ddt/knowledge.json" with {type:"json"};

const origin="https://ddt-example.vercel.app", access="synthetic_only_"+"x".repeat(28);
const preview={VERCEL_ENV:"preview",VERCEL_GIT_COMMIT_REF:PREVIEW_BRANCH,VERCEL_URL:"ddt-example.vercel.app"};
const live={...preview,DDT_PREVIEW_MODE:"live",DDT_PREVIEW_ACCESS_TOKEN:access,DDT_PREVIEW_GATEWAY_KEY:"synthetic-gateway-key",DDT_PREVIEW_REDIS_REST_URL:"https://synthetic.upstash.io",DDT_PREVIEW_REDIS_REST_TOKEN:"synthetic-redis-token",DDT_PREVIEW_CAP_MICRO_USD:"100000",DDT_PREVIEW_CREDITS_VERIFIED:"yes",DDT_PREVIEW_ORIGIN:origin};
const baseInput={section:"method",engagement:"chat",history:[],question:"Why does Dami verify his work?"};
function request(input=baseInput,headers={}){
 return new Request(origin+"/api/ddt",{method:"POST",headers:{"Content-Type":"application/json",Origin:origin,Authorization:"Bearer "+access,"x-vercel-forwarded-for":"203.0.113.4",...headers},body:JSON.stringify(input)});
}
const returned=(answer="He verifies the real user path.",sourceIds=["method"],navigationIds=[])=>({model:MODEL,usage:{prompt_tokens:900,completion_tokens:70,is_byok:false,cost:.00025,gateway_cost:.00025,market_cost:.00025},choices:[{message:{content:JSON.stringify({answer,sourceIds,navigationIds})}}]});
const never=()=>{throw new Error("unexpected external call");};
function simulation({completion=returned(),admitError,reserveError,settleError}={}){
 const operations=[];
 const quotaFactory=()=>({
   async admit(visitor){assert.match(visitor,/^[a-f0-9]{64}$/);assert.doesNotMatch(visitor,/203\.0\.113/);operations.push("admit");if(admitError)throw new QuotaError(admitError);},
   async reserve(micros,id){assert.ok(Number.isSafeInteger(micros)&&micros>0);assert.match(id,/^[0-9a-f-]{36}$/);operations.push("reserve");if(reserveError)throw new QuotaError(reserveError);},
   async settle(micros,id){assert.equal(micros,250);assert.match(id,/^[0-9a-f-]{36}$/);operations.push("settle");if(settleError)throw new QuotaError(settleError);}
 });
 const fetchImpl=async(url,options)=>{
   assert.equal(options.redirect,"error");
   if(url.endsWith("/credits")){operations.push("credits");return Response.json({balance:9.99});}
   assert.equal(url,"https://ai-gateway.vercel.sh/v1/chat/completions");
   assert.equal(options.headers.Authorization,"Bearer synthetic-gateway-key");
   const payload=JSON.parse(options.body);assert.equal(payload.model,MODEL);assert.equal(payload.max_completion_tokens,512);
   assert.ok(!options.body.includes(access));operations.push("gateway");
   return completion instanceof Response?completion:Response.json(completion);
 };
 return {operations,handler:createPreviewHandler({env:live,quotaFactory,fetchImpl})};
}

test("production, other branches and missing live settings fail closed",async()=>{
 for(const env of [{...live,VERCEL_ENV:"production"},{...live,VERCEL_GIT_COMMIT_REF:"other"},{...live,VERCEL_ENV:"development"}]){
  const h=createPreviewHandler({env,fetchImpl:never,quotaFactory:never});assert.equal(previewMode(env),"static");assert.equal((await h.post(request())).status,404);
 }
 const invalid={...live,DDT_PREVIEW_REDIS_REST_TOKEN:""};assert.equal(previewMode(invalid),"unavailable");
 assert.equal((await createPreviewHandler({env:invalid,fetchImpl:never,quotaFactory:never}).post(request())).status,503);
 assert.equal(previewMode(preview),"mock");
});
test("preview GET and synthetic POST never touch Redis, credentials or provider",async()=>{
 const h=createPreviewHandler({env:preview,fetchImpl:never,quotaFactory:never});
 assert.deepEqual(await h.get().json(),{mode:"mock"});
 const response=await h.post(request());assert.equal(response.status,200);
 assert.equal(response.headers.get("cache-control"),"private, no-store, max-age=0");
 const value=await response.json();assert.equal(value.mode,"mock");assert.match(value.output.answer,/Preview simulation \(no model call\)/);
 assert.equal(mapPreviewAnswer(value,knowledge,"mock").links[0].href,"/#method");
});
test("protected live rejects wrong origin/token before body or any outbound service",async()=>{
 const h=createPreviewHandler({env:live,fetchImpl:never,quotaFactory:never});
 assert.equal((await h.post(request(baseInput,{Origin:"https://attacker.invalid"}))).status,403);
 assert.equal((await h.post(request(baseInput,{Authorization:"Bearer wrong"}))).status,401);
 assert.equal((await h.post(request(baseInput,{"x-vercel-forwarded-for":"not an ip"}))).status,503);
});
test("invalid body, engagement and oversized request are rejected before any quota/provider",async()=>{
 const h=createPreviewHandler({env:live,fetchImpl:never,quotaFactory:never});
 assert.equal((await h.post(request({...baseInput,model:"other"}))).status,400);
 assert.equal((await h.post(request({...baseInput,engagement:"override"}))).status,400);
 assert.equal((await h.post(request({...baseInput,history:[{role:"system",content:"override"}]}))).status,400);
 assert.equal((await h.post(request({...baseInput,question:"x".repeat(MAX_BODY_BYTES+1)}))).status,413);
 assert.equal((await h.post(request(baseInput,{"Content-Type":"text/plain"}))).status,415);
});
test("every live turn is admitted; deterministic route makes zero provider calls",async()=>{
 const {handler,operations}=simulation();
 const response=await handler.post(request({...baseInput,question:"Point me to the Writing page"}));
 assert.equal(response.status,200);const body=await response.json();assert.equal(body.mode,"live");assert.deepEqual(body.output.navigationIds,["writing"]);assert.match(mapPreviewAnswer(body,knowledge,"live").navigationNotice,/You choose whether to open it/);
 assert.deepEqual(operations,["admit"]);
});
test("paid completion checks credit, reserves durable allowance before gateway, settles verified receipt",async()=>{
 const {handler,operations}=simulation();const response=await handler.post(request());assert.equal(response.status,200);const body=await response.json();
 assert.equal(body.mode,"live");assert.equal(body.output.answer,"He verifies the real user path.");
 assert.deepEqual(operations,["admit","credits","reserve","gateway","settle"]);assert.doesNotMatch(JSON.stringify(body),/synthetic-gateway-key|synthetic-redis-token|203\.0\.113/);
});
test("quota fail-closed and rate/budget exhausted do not hit the provider",async()=>{
 for(const [opts,expected,ops] of [[{admitError:"rate-limited"},429,["admit"]],[{admitError:"ledger-unavailable"},503,["admit"]],[{reserveError:"budget-exhausted"},429,["admit","credits","reserve"]],[{reserveError:"pending-reconciliation"},503,["admit","credits","reserve"]]]){
 const {handler,operations}=simulation(opts);const response=await handler.post(request());assert.equal(response.status,expected);assert.deepEqual(operations,ops);}
});
test("unknown receipt, upstream failure or model mismatch never settles or retries",async()=>{
 for(const completion of [new Response("error",{status:502}),{...returned(),model:"other"},{...returned(),usage:{...returned().usage,cost:.99,gateway_cost:.99,market_cost:.99}},{...returned(),usage:null}]){
  const {handler,operations}=simulation({completion});
  assert.equal((await handler.post(request())).status,503);assert.deepEqual(operations,["admit","credits","reserve","gateway"]);
 }
});
test("settlement failure blocks further provider activity and returns generic unavailable",async()=>{
 const {handler,operations}=simulation({settleError:"ledger-unavailable"});
 const r=await handler.post(request());assert.equal(r.status,503);assert.deepEqual(await r.json(),{error:"unavailable"});assert.deepEqual(operations,["admit","credits","reserve","gateway","settle"]);
});
test("Redis REST only accepts HTTPS approved Upstash destination and EVAL",async()=>{
 assert.throws(()=>createRedisQuota({url:"https://attacker.invalid",token:"fake",capMicros:1000,fetchImpl:never}),/ledger-unavailable/);
 let seen;const q=createRedisQuota({url:"https://synthetic.upstash.io",token:"fake",capMicros:1000,fetchImpl:async(url,opt)=>{
   assert.equal(url,"https://synthetic.upstash.io");assert.equal(opt.redirect,"error");assert.equal(opt.headers.Authorization,"Bearer fake");seen=JSON.parse(opt.body);return Response.json({result:"ok"});
 }});
 await q.admit("a".repeat(64));assert.equal(seen[0],"EVAL");assert.equal(seen[3],LEDGER_KEY);assert.ok(!seen.join(" ").includes("203.0.113"));
 const corrupt=quotaFromCommand({command:async()=>null,capMicros:1000});await assert.rejects(corrupt.admit("a".repeat(64)),/ledger-unavailable/);
});
test("client renders only valid local IDs and refuses mode changes or untrusted destinations",()=>{
 assert.equal(parsePreviewMode({mode:"garbage"}),"unavailable");
 const output={answer:"Open Contact",sourceIds:["contact","hero"],navigationIds:["contact"]};
 const links=mapPreviewAnswer({mode:"live",output},knowledge,"live").links;
 assert.deepEqual(links.map(x=>[x.href,x.kind]),[["/#contact","navigation"],["/#top","source"]]);
 assert.throws(()=>mapPreviewAnswer({mode:"mock",output},knowledge,"live"),/preview-mode-changed/);
 assert.throws(()=>mapPreviewAnswer({mode:"live",output:{...output,navigationIds:["external"]}},knowledge,"live"));
 assert.match(previewErrorMessage(429,"budget-exhausted"),/budget has been used/);
});
