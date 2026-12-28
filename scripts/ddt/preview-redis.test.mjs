import test from "node:test";
import assert from "node:assert/strict";
import {randomUUID} from "node:crypto";
import {execFile} from "node:child_process";
import {promisify} from "node:util";
import {quotaFromCommand,LEDGER_KEY,RATE_GLOBAL_KEY,COMPANION_LEDGER_KEY,GLOBAL_RATE} from "../../src/lib/ddt/preview-quota.mjs";
const container=process.env.DDT_TEST_REDIS_CONTAINER;
const run=promisify(execFile);
function assertConcurrent(results, accepted, rejected, label) {
 const fulfilled=results.filter(result=>result.status==="fulfilled");
 const reasons=results.filter(result=>result.status==="rejected").map(result=>result.reason?.message);
 assert.equal(fulfilled.length,accepted,`${label}: unexpected rejection reasons: ${JSON.stringify(reasons)}`);
 assert.ok(reasons.every(reason=>reason===rejected),`${label}: unexpected rejection reasons: ${JSON.stringify(reasons)}`);
}

for (const [namespace,ledgerKey,rateKey] of [
 ["preview",LEDGER_KEY,RATE_GLOBAL_KEY],
 ["companion",COMPANION_LEDGER_KEY,"ddt:companion:{ddt-companion-v1}:rate:global"],
]) {
 test(`real Redis ${namespace}: atomic concurrency, receipts and admission`,{skip:!container},async()=>{
  assert.match(container,/^[a-f0-9]{64}$/); // only CI-created local service
  const command=async args=>(await run("docker",["exec",container,"redis-cli","--raw",...args])).stdout.trim();
  const same="f".repeat(64);
  const visitors=Array.from({length:30},(_,i)=>i.toString(16).padStart(64,"0"));
  const visitorPrefix=rateKey.replace(/global$/,"visitor:");
  // Reset only this test's synthetic namespace and IDs; no FLUSH.
  await command(["DEL",ledgerKey,rateKey,...[same,...visitors].map(id=>visitorPrefix+id)]);
  const quota=quotaFromCommand({capMicros:100,command,namespace});
  await assert.rejects(quota.reserve(10,randomUUID()),/ledger-unavailable/);
  await command(["HSET",ledgerKey,"capMicros","100","reservedMicros","0","verifiedBilledMicros","0","reservedCalls","0","verifiedCalls","0","halted","0","pending","","pendingMicros","0"]);
  const owner=Array.from({length:20},()=>randomUUID());
  const results=await Promise.allSettled(owner.map(id=>quota.reserve(60,id)));
  assertConcurrent(results,1,"pending-reconciliation","reservations");
  const selected=owner[results.findIndex(r=>r.status==="fulfilled")];
  assert.equal(await command(["HGET",ledgerKey,"reservedMicros"]),"60");
  await assert.rejects(quota.settle(10,randomUUID()),/receipt-unverified/);
  await assert.rejects(quota.reserve(10,randomUUID()),/pending-reconciliation/);
  await quota.settle(5,selected);
  await assert.rejects(quota.reserve(41,randomUUID()),/budget-exhausted/);
  const second=randomUUID();await quota.reserve(40,second);
  await assert.rejects(quota.settle(41,second),/receipt-unverified/);
  await assert.rejects(quota.reserve(1,randomUUID()),/pending-reconciliation/);
  assert.equal(await command(["HGET",ledgerKey,"reservedMicros"]),"100");
  await quota.settle(4,second);
  assert.equal(await command(["HGET",ledgerKey,"verifiedBilledMicros"]),"9");
  assert.equal(await command(["TTL",ledgerKey]),"-1");
  const per=await Promise.allSettled(Array.from({length:10},()=>quota.admit(same)));
  assertConcurrent(per,4,"rate-limited","per-visitor admissions");
  assert.equal(await command(["GET",rateKey]),"4");
  assert.equal(await command(["GET",visitorPrefix+same]),"4");
  const global=await Promise.allSettled(visitors.map(id=>quota.admit(id)));
  assertConcurrent(global,GLOBAL_RATE-4,"rate-limited","global admissions");
  assert.equal(await command(["GET",rateKey]),String(GLOBAL_RATE));
  assert.ok(Number(await command(["TTL",rateKey]))>0);
  await command(["HSET",ledgerKey,"halted","1"]);
  await assert.rejects(quota.admit("a".repeat(64)),/ledger-unavailable/);
  // No FLUSH; dedicated service is destroyed by CI after test.
 });
}
