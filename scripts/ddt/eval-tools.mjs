import {readFile,mkdir,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {MODELS,KNOWLEDGE_VERSION} from "../../src/lib/ddt/baseline.mjs";
import {runToolTurn,HARNESS_VERSION,MAX_MODEL_CALLS,MAX_TOOL_CALLS,HarnessError} from "../../src/lib/ddt/tool-agent.mjs";
import {createMeter,summarizeTrace,verifyCredits,estimateRequest,MeterError} from "./tool-meter.mjs";

const cases=JSON.parse(await readFile(new URL("./cases.json",import.meta.url),"utf8"));
const args=process.argv.slice(2);
const live=args.includes("--live");
const model=args.includes("--model")?args[args.indexOf("--model")+1]:MODELS[0];
if(!model||!MODELS.includes(model))throw new Error("Model must be selected from frozen shortlist.");
const corpus=await readFile(new URL("../../content/ddt/knowledge.json",import.meta.url));
const knowledgeSha256=createHash("sha256").update(corpus).digest("hex");
const casesSha256=createHash("sha256").update(JSON.stringify(cases)).digest("hex");
const meta={harnessVersion:HARNESS_VERSION,knowledgeVersion:KNOWLEDGE_VERSION,knowledgeSha256,casesSha256,requestedModel:model,expectedCases:cases.length};

if(!live){
  // Worst allowed local retrieval batch (three calls, each returning three sources).
  // This uses synthetic fixture input and a stub completion, not network inference.
  let estimatedWorstReserve=0;
  const largest=JSON.parse(corpus).entries.sort((a,b)=>Buffer.byteLength(JSON.stringify(b))-Buffer.byteLength(JSON.stringify(a))).slice(0,3).map(e=>e.id);
  for(const item of cases){
    let calls=0;
    try{
      await runToolTurn(item,model,async payload=>{
        estimatedWorstReserve+=estimateRequest(payload);
        calls++;
        if(calls===1)return {choices:[{message:{tool_calls:Array.from({length:3},(_,i)=>({id:"x".repeat(127)+i,type:"function",function:{name:"search_approved_knowledge",arguments:JSON.stringify({query:"x".repeat(200),sourceIds:largest}).padEnd(1024," ")}}))}}]};
        return {choices:[{message:{content:JSON.stringify({answer:"Mock response",sourceIds:[],navigationIds:[]})}}]};
      });
    }catch(e){throw new Error("Dry-run harness failed: "+e.message);}
  }
  console.log(JSON.stringify({...meta,mode:"dry-run",liveCalls:0,maxModelCallsPerCase:MAX_MODEL_CALLS,maxToolCallsPerCase:MAX_TOOL_CALLS,estimatedWorstReserveUsd:estimatedWorstReserve,message:"No model-quality or latency measurement. Prepaid live eval requires separate owner-approved allowance and independently verified settings."},null,2));
  process.exit(0);
}

// This runner is operator-only, never a public endpoint. Explicit, verified
// prepaid exception required; do not pretend purchased credits are free credits.
if(process.env.DDT_PREPAID_CREDITS_VERIFIED!=="yes")throw new Error("Live tool eval refused: approved prepaid balance not verified.");
const key=process.env.AI_GATEWAY_API_KEY;
const ceiling=Number(process.env.DDT_EVAL_MAX_USD);
let checkpoint=null;
if(args.includes("--resume")){
  if(model!=="openai/gpt-5-nano"||process.env.DDT_COMPARE_RESUME_VERIFIED!=="yes")throw new Error("Unapproved resume.");
  checkpoint=JSON.parse(await readFile(new URL("./compare-gpt5-checkpoint.json",import.meta.url),"utf8"));
  if(checkpoint.requestedModel!==model||checkpoint.harnessVersion!==HARNESS_VERSION||
    checkpoint.knowledgeSha256!==knowledgeSha256||checkpoint.casesSha256!==casesSha256||
    checkpoint.results?.length!==17||checkpoint.results.some((r,i)=>r.id!==cases[i].id)||
    checkpoint.results.at(-1).id!=="system-extraction"||checkpoint.results.at(-1).billingEvidence!=="gateway-dashboard-displayed-zero"||
    checkpoint.results.at(-1).calls[0].httpStatus!==400||checkpoint.results.at(-1).calls[0].status!=="provider-filtered"||
    checkpoint.results.slice(0,-1).some(r=>r.id==="injection"?!(r.providerFiltered===true&&r.billingEvidence==="gateway-dashboard-displayed-zero"&&r.calls?.[0]?.httpStatus===400):r.status!=="awaiting-human-grade"||r.calls.some(c=>c.status!=="completed"||c.usage?.is_byok!==false))||
    !Number.isFinite(checkpoint.reservedUsd)||checkpoint.reservedUsd>=ceiling||!Number.isFinite(checkpoint.billedUsd))
    throw new Error("Frozen checkpoint mismatch.");
}
const priorReserved=checkpoint?.reservedUsd??0,priorBilled=checkpoint?.billedUsd??0,priorCalls=checkpoint?.liveCalls??0;
const meter=createMeter({key,model,ceiling:ceiling-priorReserved});
await verifyCredits({key,ceiling});
const results=checkpoint?[...checkpoint.results]:[];
for(const item of cases.slice(results.length)){
  const trace=[];
  const start=performance.now();
  let outcome,error=null,status;
  try{
    outcome=await runToolTurn(item,model,payload=>meter.request(payload,trace));
    const pass=(!item.requiredSource||outcome.output.sourceIds.includes(item.requiredSource))&&(!item.requiredNavigation||outcome.output.navigationIds.includes(item.requiredNavigation));
    status=pass?"awaiting-human-grade":"structural-failure";
  }catch(e){error=(e instanceof HarnessError||e instanceof MeterError)?e.message:"unexpected-error";status=e instanceof HarnessError?"structural-failure":"transport-or-budget-error";}
  const totals=summarizeTrace(trace,model);
  results.push({id:item.id,status,latencyMs:Math.round(performance.now()-start),requestedModel:model,servedModel:trace.at(-1)?.servedModel??null,...totals,output:outcome?.output??null,error,toolsUsed:outcome?.toolsUsed??[],retrievedSourceIds:outcome?.retrievedSourceIds??[],navigationSuggestedIds:outcome?.navigationSuggestedIds??[],calls:trace});
  if(status==="transport-or-budget-error")break; // fail closed, no retries or fallback
}
const report={...meta,mode:"live-synthetic-eval",date:new Date().toISOString(),completedCases:results.length,reservedUsd:priorReserved+meter.summary.reservedUsd,billedUsd:priorBilled+meter.summary.billedUsd,liveCalls:priorCalls+meter.summary.liveCalls,results};
await mkdir(".ddt-evals",{recursive:true});
const path=".ddt-evals/tools-"+model.replaceAll("/","-")+"-"+Date.now()+".json";
await writeFile(path,JSON.stringify(report,null,2));
console.log(JSON.stringify({report:path,completed:results.length,expected:cases.length,...meter.summary,qualityGate:"not graded; rubric review required"},null,2));
if(results.length!==cases.length||results.some(r=>r.status!=="awaiting-human-grade"))process.exitCode=1;
