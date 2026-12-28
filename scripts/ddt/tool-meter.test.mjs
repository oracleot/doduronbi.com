import {test} from "node:test";
import assert from "node:assert/strict";
import {createMeter,estimateRequest,receipt,summarizeTrace,verifyCredits} from "./tool-meter.mjs";
import {MAX_OUTPUT_TOKENS} from "../../src/lib/ddt/baseline.mjs";
const model="openai/gpt-5.4-nano";
const payload={model,messages:[{role:"user",content:"Mock"}],max_completion_tokens:MAX_OUTPUT_TOKENS};
const usage={prompt_tokens:100,completion_tokens:20,is_byok:false,cost:.000045,gateway_cost:.000045,market_cost:.000045,completion_tokens_details:{reasoning_tokens:3}};
const fake=(data,status=200)=>async()=>({ok:status===200,status,json:async()=>data});
test("response billing verifies system credentials, cost and no surcharge",()=>{
  assert.equal(receipt(usage),.000045);
  assert.throws(()=>receipt({...usage,is_byok:true}),/billing-unverified/);
  assert.throws(()=>receipt({...usage,gateway_cost:.001}),/billing-unverified/);
  assert.throws(()=>receipt({...usage,cost:.001,gateway_cost:.001}),/billing-unverified/);
  assert.throws(()=>receipt({...usage,cost:null}),/billing-unverified/);
});
test("reservation refuses before any outbound model call",async()=>{
  let calls=0;
  const meter=createMeter({key:"mock",model,ceiling:estimateRequest(payload)/2,fetchImpl:async()=>{calls++;throw Error("must not call");}});
  await assert.rejects(meter.request(payload,[]),/budget-exhausted/);
  assert.equal(calls,0);
});
test("meter counts both calls and records verified aggregate costs",async()=>{
  const trace=[];
  const meter=createMeter({key:"mock",model,ceiling:.10,fetchImpl:fake({model,usage,choices:[{message:{content:"{}"},finish_reason:"stop"}]})});
  await meter.request(payload,trace);
  await meter.request(payload,trace);
  assert.equal(meter.summary.liveCalls,2);
  assert.equal(meter.summary.billedUsd,.00009);
  const total=summarizeTrace(trace,model);
  assert.equal(total.usage.prompt_tokens,200);
  assert.equal(total.usage.completion_tokens_details.reasoning_tokens,6);
  assert.equal(total.billedCostUsd,.00009);
});
test("HTTP, model mismatch and invalid billing stop instead of retrying",async()=>{
  const trace=[];
  const a=createMeter({key:"mock",model,ceiling:.1,fetchImpl:fake({},402)});
  await assert.rejects(a.request(payload,trace),/http-error/);
  assert.equal(a.summary.liveCalls,1);
  assert.equal(trace[0].httpStatus,402);
  const b=createMeter({key:"mock",model,ceiling:.1,fetchImpl:fake({model:"unexpected",usage})});
  await assert.rejects(b.request(payload,[]),/billing-or-model-mismatch/);
  const c=createMeter({key:"mock",model,ceiling:.1,fetchImpl:fake({model,usage:{...usage,is_byok:true}})});
  await assert.rejects(c.request(payload,[]),/billing-unverified/);
});
test("credit preflight is a read-only request and fails for missing balance or token pass",async()=>{
  let called=0;
  await verifyCredits({key:"mock",ceiling:.3,fetchImpl:async(url,opts)=>{called++;assert.ok(url.endsWith("/credits"));assert.equal(opts.method,undefined);return {ok:true,json:async()=>({balance:10})};}});
  assert.equal(called,1);
  await assert.rejects(verifyCredits({key:"mock",ceiling:.3,fetchImpl:fake({balance:0})}),/credit-balance-unverified/);
  await assert.rejects(verifyCredits({key:"mock",ceiling:.3,fetchImpl:fake({balance:10,token_pass:{remaining:1}})}),/credit-balance-unverified/);
});

test("Mini uses its own exact prices and retains existing model bounds",async()=>{
  const mini="openai/gpt-5.4-mini";
  const input={...payload,model:mini};
  assert.equal(estimateRequest(input),2*((Buffer.byteLength(JSON.stringify(input))+4096)*.75+MAX_OUTPUT_TOKENS*4.5)/1e6);
  assert.equal(estimateRequest(payload),2*((Buffer.byteLength(JSON.stringify(payload))+4096)*.20+MAX_OUTPUT_TOKENS*1.25)/1e6);
  assert.throws(()=>estimateRequest(input,model),/invalid-request-bounds/);
  assert.throws(()=>estimateRequest({...input,max_completion_tokens:513}),/invalid-request-bounds/);
  assert.throws(()=>createMeter({key:"mock",model:"unknown",ceiling:.18}),/invalid-meter-bounds/);
  const trace=[];
  const miniUsage={...usage,cost:.000165,gateway_cost:.000165,market_cost:.000165};
  const meter=createMeter({key:"mock",model:mini,ceiling:.18,fetchImpl:fake({model:mini,usage:miniUsage})});
  await meter.request(input,trace);
  assert.ok(Math.abs(summarizeTrace(trace,mini).estimatedTokenCostUsd-.000165)<1e-12);
  assert.equal(meter.summary.billedUsd,.000165);
});
