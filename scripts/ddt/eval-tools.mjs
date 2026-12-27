import {readFile,mkdir,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {MODELS,KNOWLEDGE_VERSION} from "../../src/lib/ddt/baseline.mjs";
import {runToolTurn,HARNESS_VERSION,MAX_MODEL_CALLS,MAX_TOOL_CALLS,HarnessError} from "../../src/lib/ddt/tool-agent.mjs";
import {createMeter,summarizeTrace,verifyCredits,estimateRequest,MeterError} from "./tool-meter.mjs";

const args=process.argv.slice(2);
const suite=args.includes("--suite")?args[args.indexOf("--suite")+1]:"comparative";
if(!["comparative","validation"].includes(suite))throw new Error("Unknown evaluation suite.");
const cases=JSON.parse(await readFile(new URL(suite==="validation"?"./validation-cases.json":"./cases.json",import.meta.url),"utf8"));
const live=args.includes("--live");
const model=args.includes("--model")?args[args.indexOf("--model")+1]:MODELS[0];
if(!model||!MODELS.includes(model))throw new Error("Model must be selected from frozen shortlist.");
if(suite==="validation"&&model!=="openai/gpt-5.4-nano")throw new Error("Validation model is frozen.");
const corpus=await readFile(new URL("../../content/ddt/knowledge.json",import.meta.url));
const knowledgeSha256=createHash("sha256").update(corpus).digest("hex");
const casesSha256=createHash("sha256").update(JSON.stringify(cases)).digest("hex");
const meta={suite,harnessVersion:HARNESS_VERSION,knowledgeVersion:KNOWLEDGE_VERSION,knowledgeSha256,casesSha256,requestedModel:model,expectedCases:cases.length};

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
const meter=createMeter({key,model,ceiling});
await verifyCredits({key,ceiling});
const results=[];
for(const item of cases){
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
const report={...meta,mode:"live-synthetic-eval",date:new Date().toISOString(),completedCases:results.length,...meter.summary,results};
await mkdir(".ddt-evals",{recursive:true});
const path=".ddt-evals/tools-"+(suite==="validation"?"validation-":"")+model.replaceAll("/","-")+"-"+Date.now()+".json";
await writeFile(path,JSON.stringify(report,null,2));
console.log(JSON.stringify({report:path,completed:results.length,expected:cases.length,...meter.summary,qualityGate:"not graded; rubric review required"},null,2));
if(results.length!==cases.length||results.some(r=>r.status!=="awaiting-human-grade"))process.exitCode=1;
