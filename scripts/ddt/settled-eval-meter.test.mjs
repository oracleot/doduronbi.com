import {test} from "node:test";
import assert from "node:assert/strict";
import {createSettledEvalMeter,MINI,maxMiniReservation} from "./settled-eval-meter.mjs";
import {estimateRequest} from "./tool-meter.mjs";
const payload={model:MINI,messages:[{role:"user",content:"mock"}],max_completion_tokens:512};
const cost=.001;
const response={model:MINI,usage:{prompt_tokens:100,completion_tokens:20,is_byok:false,cost,gateway_cost:cost,market_cost:cost}};
const ok=async()=>({ok:true,status:200,json:async()=>response});
const near=(a,b)=>assert.ok(Math.abs(a-b)<1e-10);
test("settle verified receipts; lifetime reservation is telemetry, not spend",async()=>{
  const estimate=estimateRequest(payload);
  const cap=estimate+.0025;
  const meter=createSettledEvalMeter({key:"mock",model:MINI,ceiling:cap,fetchImpl:ok});
  for(let i=0;i<3;i++)await meter.request(payload,[]);
  near(meter.summary.billedUsd,.003);
  near(meter.summary.reservedUsd,estimate*3);
  assert.equal(meter.summary.pendingUsd,0);
  await assert.rejects(meter.request(payload,[]),/budget-exhausted/);
  assert.equal(meter.summary.liveCalls,3);
  assert.equal(meter.summary.halted,true);
});
test("unknown billing preserves entire reservation and blocks further calls",async()=>{
  let calls=0;
  const meter=createSettledEvalMeter({key:"mock",model:MINI,ceiling:.18,
    fetchImpl:async()=>{calls++;throw Error("timeout");}});
  await assert.rejects(meter.request(payload,[]),/transport-error/);
  near(meter.summary.pendingUsd,estimateRequest(payload));
  assert.equal(meter.summary.halted,true);
  await assert.rejects(meter.request(payload,[]),/meter-closed/);
  assert.equal(calls,1);
});
test("model/receipt mismatch freezes meter and prevents retry",async()=>{
  let calls=0;
  const meter=createSettledEvalMeter({key:"mock",model:MINI,ceiling:.18,
    fetchImpl:async()=>{calls++;return {ok:true,json:async()=>({...response,model:"unexpected"})};}});
  await assert.rejects(meter.request(payload,[]),/billing-or-model-mismatch/);
  assert.ok(meter.summary.pendingUsd>0);
  await assert.rejects(meter.request(payload,[]),/meter-closed/);
  assert.equal(calls,1);
});
test("refuse an unaffordable request before any network call",async()=>{
  const meter=createSettledEvalMeter({key:"mock",model:MINI,ceiling:estimateRequest(payload)/2,
    fetchImpl:async()=>{throw Error("must not call");}});
  await assert.rejects(meter.request(payload,[]),/budget-exhausted/);
  assert.equal(meter.summary.liveCalls,0);
  assert.equal(meter.summary.pendingUsd,0);
  assert.throws(()=>createSettledEvalMeter({key:"mock",model:"nano",ceiling:.18}),/invalid-meter-bounds/);
  assert.equal(maxMiniReservation,.047616);
});
test("second in-flight request cannot double-spend",async()=>{
  let release;
  const wait=new Promise(resolve=>{release=resolve;});
  const meter=createSettledEvalMeter({key:"mock",model:MINI,ceiling:.18,
    fetchImpl:async()=>{await wait;return ok();}});
  const first=meter.request(payload,[]);
  await assert.rejects(meter.request(payload,[]),/meter-closed/);
  release();
  await first;
  assert.equal(meter.summary.liveCalls,1);
  assert.equal(meter.summary.pendingUsd,0);
});
