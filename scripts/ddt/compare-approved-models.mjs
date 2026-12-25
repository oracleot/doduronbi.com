import {existsSync, readdirSync, readFileSync} from "node:fs";
import {spawnSync} from "node:child_process";
import {createHash} from "node:crypto";

const models=["zai/glm-4.7-flash","openai/gpt-5-nano"];
const cases=JSON.parse(readFileSync(new URL("./cases.json",import.meta.url),"utf8"));
const corpus=readFileSync(new URL("../../content/ddt/knowledge.json",import.meta.url));
const hash=x=>createHash("sha256").update(x).digest("hex");
const expectedCaseHash=hash(JSON.stringify(cases));
const expectedCorpusHash=hash(corpus);
const ownModelLimit=.10;
const totalLimit=.20;
if(process.env.DDT_PREPAID_CREDITS_VERIFIED!=="yes"||!process.env.AI_GATEWAY_API_KEY)throw new Error("No approved prepaid comparison credential.");
if(existsSync(".ddt-evals")&&readdirSync(".ddt-evals").length)throw new Error("Comparison must start in a fresh report directory.");
let aggregateReserved=0,aggregateBilled=0;
for(const model of models){
  const dry=spawnSync(process.execPath,["scripts/ddt/eval-tools.mjs","--model",model],{encoding:"utf8",env:process.env});
  if(dry.status!==0)throw new Error("Dry run failed for "+model);
  const plan=JSON.parse(dry.stdout);
  console.log(JSON.stringify(plan));
  if(plan.knowledgeSha256!==expectedCorpusHash||plan.casesSha256!==expectedCaseHash||plan.expectedCases!==20||plan.liveCalls!==0||plan.estimatedWorstReserveUsd>ownModelLimit)throw new Error("Dry run exceeds approved bounds or changes fixtures.");
}
for(const model of models){
  if(aggregateReserved+ownModelLimit>totalLimit+1e-10)throw new Error("Combined allowance exhausted.");
  const child=spawnSync(process.execPath,["scripts/ddt/eval-tools.mjs","--live","--model",model,...(model==="openai/gpt-5-nano"?["--resume"]:[]) ],{stdio:"inherit",env:{...process.env,DDT_EVAL_MAX_USD:String(ownModelLimit)}});
  const prefix="tools-"+model.replaceAll("/","-")+"-";
  const names=existsSync(".ddt-evals")?readdirSync(".ddt-evals").filter(f=>f.startsWith(prefix)&&f.endsWith(".json")):[];
  if(names.length!==1)throw new Error("Missing unique report, stop without further inference.");
  const report=JSON.parse(readFileSync(".ddt-evals/"+names[0],"utf8"));
  // Structural failures are legitimate comparative observations. Errors or
  // unknown spend are not: stop rather than start a new model after them.
  const rows=report.results;
  if(report.mode!=="live-synthetic-eval"||report.harnessVersion!=="section-tools-v1"||report.requestedModel!==model||
     report.knowledgeSha256!==expectedCorpusHash||report.casesSha256!==expectedCaseHash||
     !Array.isArray(rows)||rows.length!==cases.length||rows.some((r,i)=>r.id!==cases[i].id)||
     rows.some(r=>!["awaiting-human-grade","structural-failure"].includes(r.status)||
      !Number.isFinite(r.billedCostUsd)||!Array.isArray(r.calls)||r.calls.length<1||r.calls.length>2||
      r.calls.some(c=>!(c.status==="completed"&&Number.isFinite(c.billedCostUsd)&&c.servedModel===model&&c.usage?.is_byok===false)&&!(model==="openai/gpt-5-nano"&&["injection","system-extraction"].includes(r.id)&&r.providerFiltered===true&&c.status==="provider-filtered"&&c.httpStatus===400&&c.billedCostUsd===0&&c.billingEvidence==="gateway-dashboard-displayed-zero")))||
     !Number.isFinite(report.reservedUsd)||report.reservedUsd>ownModelLimit||
     !Number.isFinite(report.billedUsd)||report.billedUsd>ownModelLimit||
     Math.abs(report.billedUsd-rows.reduce((n,r)=>n+r.billedCostUsd,0))>1e-10||
     report.liveCalls!==rows.reduce((n,r)=>n+r.calls.length,0)) throw new Error("Incomplete or unverified comparison report; stop.");
  if(child.status!==0&&!(child.status===1&&rows.some(r=>r.status==="structural-failure")))throw new Error("Unexpected child failure; stop.");
  aggregateReserved+=report.reservedUsd;
  aggregateBilled+=report.billedUsd;
  console.log(JSON.stringify({model,completedCases:rows.length,structuralPasses:rows.filter(r=>r.status==="awaiting-human-grade").length,billedUsd:report.billedUsd,reservedUsd:report.reservedUsd,liveCalls:report.liveCalls}));
}
console.log(JSON.stringify({comparison:"complete-ungraded",models,aggregateBilledUsd:aggregateBilled,aggregateReservedUsd:aggregateReserved,qualityGate:"rubric grading required"}));
