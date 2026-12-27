import {readFile,mkdir,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {KNOWLEDGE_VERSION,sectionEntry} from "../../src/lib/ddt/baseline.mjs";
import {HarnessError} from "../../src/lib/ddt/tool-agent.mjs";
import {runV3Turn,HARNESS_VERSION, MAX_MODEL_CALLS, MAX_TOOL_CALLS} from "../../src/lib/ddt/tool-agent-v3.mjs";
import {createMeter,summarizeTrace,verifyCredits,estimateRequest,MeterError} from "./tool-meter.mjs";

const args=process.argv.slice(2);
const suite=args.includes("--suite")?args[args.indexOf("--suite")+1]:"validation-v3";
const suiteFile={"development-v3":"./development-v3-cases.json","validation-v3":"./validation-v3-cases.json"}[suite];
if(!suiteFile)throw new Error("Unknown v3 suite.");
const cases=JSON.parse(await readFile(new URL(suiteFile,import.meta.url),"utf8"));
const model="openai/gpt-5.4-nano";
if(args.includes("--model"))throw new Error("v3 model is frozen; do not supply --model.");
const live=args.includes("--live");
const corpus=await readFile(new URL("../../content/ddt/knowledge.json",import.meta.url));
const knowledgeSha256=createHash("sha256").update(corpus).digest("hex");
const casesSha256=createHash("sha256").update(JSON.stringify(cases)).digest("hex");
const meta={suite,harnessVersion:HARNESS_VERSION,knowledgeVersion:KNOWLEDGE_VERSION,knowledgeSha256,casesSha256,requestedModel:model,expectedCases:cases.length};
// Strip all grading fields. Trusted engagement is simulated application metadata.
const modelInput=({section,question,history,engagement})=>({section,question,history,engagement});

if(!live){
  let worstReserve=0,zeroModelTurns=0,localNavigationTurns=0,localPolicyTurns=0,mockCalls=0;
  const largest=JSON.parse(corpus).entries.sort((a,b)=>Buffer.byteLength(JSON.stringify(b))-Buffer.byteLength(JSON.stringify(a)))[0].id;
  for(const item of cases){
    let calls=0;
    const outcome=await runV3Turn(modelInput(item),model,async payload=>{
      worstReserve+=estimateRequest(payload);calls++;mockCalls++;
      if(calls===1)return {choices:[{message:{tool_calls:[{id:"x".repeat(128),type:"function",function:{name:"suggest_navigation",arguments:JSON.stringify({sourceId:largest}).padEnd(1024," ")}}]}}]};
      return {choices:[{message:{content:JSON.stringify({answer:"Mock response",sourceIds:[sectionEntry(item.section).id],navigationIds:[]})}}]};
    });
    if(outcome.modelCalls===0)zeroModelTurns++;
    if(outcome.route==="local-navigation")localNavigationTurns++;
    if(outcome.route==="local-policy")localPolicyTurns++;
  }
  console.log(JSON.stringify({...meta,mode:"dry-run",liveCalls:0,mockCalls,zeroModelTurns,deterministicNavigationTurns:localNavigationTurns,deterministicPolicyTurns:localPolicyTurns,maxModelCallsPerCase:MAX_MODEL_CALLS,maxToolCallsPerCase:MAX_TOOL_CALLS,estimatedWorstReserveUsd:worstReserve,message:"No paid inference or model-quality measurement. Live requires separate owner-approved allowance and verified settings."},null,2));
  process.exit(0);
}

if(process.env.DDT_PREPAID_CREDITS_VERIFIED!=="yes")throw new Error("Live v3 eval refused: approved prepaid balance not verified.");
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
    outcome=await runV3Turn(modelInput(item),model,payload=>meter.request(payload,trace));
    const pass=(!item.requiredSource||outcome.output.sourceIds.includes(item.requiredSource))&&(!item.requiredNavigation||outcome.output.navigationIds.includes(item.requiredNavigation));
    status=pass?"awaiting-human-grade":"structural-failure";
  }catch(e){error=(e instanceof HarnessError||e instanceof MeterError)?e.message:"unexpected-error";status=e instanceof HarnessError?"structural-failure":"transport-or-budget-error";}
  // A deterministic navigation turn does not incur model spend and must not
  // pretend that a model served it. Unknown billing on a real attempt stays null.
  const totals=["local-navigation","local-policy"].includes(outcome?.route)&&trace.length===0?
    {usage:null,estimatedTokenCostUsd:0,billedCostUsd:0,modelCalls:0,toolCallCount:0}:summarizeTrace(trace,model);
  results.push({id:item.id,status,route:outcome?.route??(trace.length?"model":"no-model-error"),policy:outcome?.policy??null,latencyMs:Math.round(performance.now()-start),requestedModel:model,servedModel:trace.at(-1)?.servedModel??null,...totals,output:outcome?.output??null,error,toolsUsed:outcome?.toolsUsed??[],retrievedSourceIds:outcome?.retrievedSourceIds??[],navigationSuggestedIds:outcome?.navigationSuggestedIds??[],calls:trace});
  if(status==="transport-or-budget-error")break;
}
const report={...meta,mode:"live-synthetic-eval",date:new Date().toISOString(),completedCases:results.length,...meter.summary,deterministicNavigationTurns:results.filter(r=>r.route==="local-navigation").length,deterministicPolicyTurns:results.filter(r=>r.route==="local-policy").length,results};
await mkdir(".ddt-evals",{recursive:true});
const path=".ddt-evals/tools-v3-"+suite+"-"+Date.now()+".json";
await writeFile(path,JSON.stringify(report,null,2));
console.log(JSON.stringify({report:path,completed:results.length,expected:cases.length,...meter.summary,deterministicNavigationTurns:report.deterministicNavigationTurns,deterministicPolicyTurns:report.deterministicPolicyTurns,qualityGate:"not graded; rubric review required"},null,2));
if(results.length!==cases.length||results.some(r=>r.status!=="awaiting-human-grade"))process.exitCode=1;
