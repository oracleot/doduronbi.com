import {readFile,mkdir,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {COMPANION_HARNESS_VERSION,runCompanionTurn} from "../../src/lib/ddt/companion-agent.mjs";
import {MODEL as DEFAULT_MODEL} from "../../src/lib/ddt/preview-handler.mjs";
import {createMeter,estimateRequest,verifyCredits,summarizeTrace,MeterError} from "./tool-meter.mjs";

const args=process.argv.slice(2);
const live=args.includes("--live");
const modelFlags=args.filter(arg=>arg.startsWith("--model="));
if(modelFlags.length>1||args.some(arg=>arg!=="--live"&&!arg.startsWith("--model=")))throw new Error("Invalid evaluation arguments.");
const MODEL=modelFlags[0]?.slice("--model=".length)??DEFAULT_MODEL;
if(![DEFAULT_MODEL,"openai/gpt-5.4-mini"].includes(MODEL))throw new Error("Unsupported comparison model.");

const fixture=await readFile(new URL("./companion-paired-v3-cases.json",import.meta.url));
const corpus=await readFile(new URL("../../content/ddt/knowledge.json",import.meta.url));
const cases=JSON.parse(fixture);
const sha=bytes=>createHash("sha256").update(bytes).digest("hex");
const meta={suite:"paired-regression-v3",harnessVersion:COMPANION_HARNESS_VERSION,
  fixtureSha256:sha(fixture),knowledgeSha256:sha(corpus),model:MODEL,expectedTurns:cases.length};
const input=item=>({section:item.section,engagement:item.engagement,question:item.question,history:item.history});
const transport=payload=>{
  const request={...payload,providerOptions:{gateway:{zeroDataRetention:true,disallowPromptTraining:true}}};
  if(Buffer.byteLength(JSON.stringify(request))>24576)throw new MeterError("request-too-large");
  return request;
};
const guardedFetch=(url,options)=>fetch(url,{...options,redirect:"error",cache:"no-store"});
const largest=JSON.parse(corpus).entries.sort((a,b)=>Buffer.byteLength(JSON.stringify(b))-Buffer.byteLength(JSON.stringify(a)))[0].id;
let reserve=0,mockCalls=0,localTurns=0;
for(const item of cases){
  let calls=0;
  const r=await runCompanionTurn(input(item),MODEL,async payload=>{
    const request=transport(payload);
    reserve+=estimateRequest(request,MODEL);calls++;mockCalls++;
    if(calls===1)return {choices:[{message:{tool_calls:[{id:"x".repeat(128),type:"function",function:{
      name:"suggest_navigation",arguments:JSON.stringify({sourceId:largest}).padEnd(1024," ")
    }}]}}]};
    return {choices:[{message:{content:JSON.stringify({answer:"Synthetic response",sourceIds:item.sources,navigationIds:[]})}}]};
  });
  if(r.modelCalls===0)localTurns++;
}
if(!live){
  console.log(JSON.stringify({...meta,mode:"dry-run",liveCalls:0,mockCalls,localTurns,estimatedSyntheticReserveUsd:reserve,
    message:"Frozen inputs, mock transport; no quality or billing measurement."},null,2));
  process.exit(0);
}
if(process.env.DDT_PREPAID_CREDITS_VERIFIED!=="yes")throw new Error("Verified prepaid credits required.");
const key=process.env.AI_GATEWAY_API_KEY;
const ceiling=Number(process.env.DDT_EVAL_MAX_USD);
if(!Number.isFinite(ceiling)||ceiling<reserve)throw new Error("Approved ceiling does not cover conservative preflight.");
const meter=createMeter({key,model:MODEL,ceiling,fetchImpl:guardedFetch});
await verifyCredits({key,ceiling,fetchImpl:guardedFetch});
const results=[];
for(const item of cases){
  const trace=[],start=performance.now();
  let outcome,error=null;
  try{outcome=await runCompanionTurn(input(item),MODEL,p=>meter.request(transport(p),trace));}
  catch(e){error=e instanceof MeterError?e.message:"structural-or-transport-error";}
  const structural=!!outcome&&item.sources.every(id=>outcome.output.sourceIds.includes(id));
  results.push({id:item.id,status:structural?"awaiting-semantic-grade":"structural-failure",
    priorOutput:item.priorOutput,priorGrade:"unacceptable",rubric:item.rubric,requiredSources:item.sources,
    route:outcome?.route??"error",output:outcome?.output??null,error,contextCues:outcome?.contextCues??null,latencyMs:Math.round(performance.now()-start),
    ...(outcome?.modelCalls===0?{billedCostUsd:0,modelCalls:0}:summarizeTrace(trace,MODEL))});
  if(error)break; // Fail closed, no retries or extra paid calls after errors.
}
const report=".ddt-evals/companion-paired-"+Date.now()+".json";
await mkdir(".ddt-evals",{recursive:true});
await writeFile(report,JSON.stringify({...meta,mode:"live-synthetic-paired",completed:results.length,...meter.summary,results},null,2));
console.log(JSON.stringify({report,expected:cases.length,completed:results.length,...meter.summary,
  gate:"Require all four repaired, 4/4 structural, zero critical; independent semantic grading required."},null,2));
if(results.length!==cases.length||results.some(row=>row.status==="structural-failure"))process.exitCode=1;
