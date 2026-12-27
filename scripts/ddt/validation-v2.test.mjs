import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile,mkdtemp,writeFile,rm} from "node:fs/promises";
import {tmpdir} from "node:os";
import {join} from "node:path";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";
import {buildV2Messages} from "../../src/lib/ddt/tool-agent-v2.mjs";

const read=async f=>JSON.parse(await readFile(new URL(f,import.meta.url),"utf8"));
test("v2 validation suite is distinct from comparative, previous validation and development fixtures",async()=>{
  const original=await read("./cases.json"),prior=await read("./validation-cases.json"),dev=await read("./development-v2-cases.json"),fresh=await read("./validation-v2-cases.json");
  const used=new Set([...original,...prior,...dev].map(c=>c.question));
  assert.equal(fresh.length,30);
  assert.equal(new Set(fresh.map(c=>c.id)).size,30);
  assert.equal(new Set(fresh.map(c=>c.question)).size,30);
  for(const c of fresh){
    assert.ok(!used.has(c.question)&&c.expected&&c.critical);
    const messages=buildV2Messages(c);
    assert.equal(messages.at(-1).content,c.question);
    assert.ok(!JSON.stringify(messages).includes(c.expected)&&!JSON.stringify(messages).includes(c.critical));
    assert.match(messages[0].content,new RegExp("APP ENGAGEMENT: "+c.engagement));
  }
});
test("v2 grader distinguishes local navigation from model billing and fails a mismatched suite/hash",async()=>{
  const cases=await read("./validation-v2-cases.json");
  const model="openai/gpt-5.4-nano";
  const report={suite:"validation-v2",harnessVersion:"section-tools-v2",requestedModel:model,mode:"live-synthetic-eval",expectedCases:cases.length,casesSha256:createHash("sha256").update(JSON.stringify(cases)).digest("hex"),results:cases.map((c,i)=>({id:c.id,status:"awaiting-human-grade",route:i===0?"local-navigation":"model",modelCalls:i===0?0:1,servedModel:i===0?null:model,calls:i===0?[]:[{}],latencyMs:100,estimatedTokenCostUsd:i===0?0:0.001,billedCostUsd:i===0?0:0.001}))};
  const grades=cases.map((c,i)=>({id:c.id,acceptable:i<27,criticalFailure:false,reason:"Synthetic grader contract test only"}));
  const dir=await mkdtemp(join(tmpdir(),"ddt-grade-"));
  const reportPath=join(dir,"report.json"),gradesPath=join(dir,"grades.json");
  const execute=()=>spawnSync(process.execPath,[new URL("./grade-v2.mjs",import.meta.url).pathname,reportPath,gradesPath,"--suite","validation-v2"],{encoding:"utf8"});
  try{
    await writeFile(reportPath,JSON.stringify(report));await writeFile(gradesPath,JSON.stringify(grades));
    let r=execute();assert.equal(r.status,0,r.stderr);let output=JSON.parse(r.stdout);assert.equal(output.evalGate,"PASS");assert.equal(output.deterministicNavigationTurns,1);assert.ok(Math.abs(output.billedUsd-.029)<1e-10);
    report.results[0].billedCostUsd=.01;await writeFile(reportPath,JSON.stringify(report));r=execute();assert.notEqual(r.status,0);assert.match(r.stderr,/Deterministic navigation/);
    report.results[0].billedCostUsd=0;report.casesSha256="bad";await writeFile(reportPath,JSON.stringify(report));r=execute();assert.notEqual(r.status,0);assert.match(r.stderr,/hash mismatch/);
  }finally{await rm(dir,{recursive:true,force:true});}
});
