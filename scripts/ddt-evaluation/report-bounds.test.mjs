import {test} from "node:test";
import assert from "node:assert/strict";
import {preflightWithinCap,reportWithinCap,assessReport,MAX_MINI_REQUEST_RESERVE} from "./report-bounds.mjs";
const cfg={settled:true,cap:.18,turns:2};
const report={reservationMode:"settled",billedUsd:.008,reservedUsd:.25,pendingUsd:0,halted:false,
  liveCalls:2,completed:2,results:[{status:"awaiting-semantic-grade",billedCostUsd:.003},{status:"awaiting-semantic-grade",billedCostUsd:.005}]};
test("cumulative reservation is telemetry, not spend in settled mode",()=>{
  assert.equal(reportWithinCap(report,cfg),true);
  assert.equal(reportWithinCap(report,{...cfg,settled:false}),false);
  assert.equal(reportWithinCap({...report,billedUsd:.17,pendingUsd:.02},cfg),false);
  assert.equal(reportWithinCap({...report,pendingUsd:-1},cfg),false);
  assert.equal(reportWithinCap({...report,pendingUsd:NaN},cfg),false);
  assert.equal(reportWithinCap({...report,reservedUsd:.001},cfg),false);
});
test("unknown or mismatched receipts cannot yield verified billing",()=>{
  assert.deepEqual(assessReport(report,cfg),{structuralPasses:2,complete:true,receiptsVerified:true});
  assert.equal(assessReport({...report,pendingUsd:.04,halted:true},cfg).receiptsVerified,false);
  assert.equal(assessReport({...report,billedUsd:.009},cfg).receiptsVerified,false);
  assert.equal(assessReport({...report,results:report.results.slice(0,1)},cfg).receiptsVerified,false);
  assert.equal(assessReport({...report,results:[report.results[0],{status:"structural-failure",billedCostUsd:null}]},cfg).receiptsVerified,false);
});
test("settled preflight validates hard request ceiling",()=>{
  const dry={estimatedSyntheticReserveUsd:1.023213,reservationMode:"settled",
    maximumRequestReserveUsd:MAX_MINI_REQUEST_RESERVE,maximumMockRequestReserveUsd:.043617};
  assert.equal(preflightWithinCap(dry,cfg),true);
  assert.equal(preflightWithinCap(dry,{...cfg,cap:.04}),false);
  assert.equal(preflightWithinCap({...dry,maximumRequestReserveUsd:.001},cfg),false);
  assert.equal(preflightWithinCap({...dry,maximumMockRequestReserveUsd:.05},cfg),false);
  assert.equal(preflightWithinCap(dry,{...cfg,settled:false}),false);
});
