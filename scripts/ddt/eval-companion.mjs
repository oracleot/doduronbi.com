import {readFile,mkdir,writeFile} from "node:fs/promises";
import {createHash} from "node:crypto";
import {COMPANION_HARNESS_VERSION,runCompanionTurn} from "../../src/lib/ddt/companion-agent.mjs";
import {MODEL as DEFAULT_MODEL} from "../../src/lib/ddt/preview-handler.mjs";
import {MAX_MODEL_CALLS} from "../../src/lib/ddt/tool-agent-v3.mjs";
import {createMeter,estimateRequest,verifyCredits,summarizeTrace,MeterError} from "./tool-meter.mjs";
import {createSettledEvalMeter,MINI,maxMiniReservation} from "./settled-eval-meter.mjs";

const args=process.argv.slice(2);
const live=args.includes("--live");
const suiteName=args.find(arg=>arg.startsWith("--suite="))?.slice(8)??"fresh-v3";
const modelFlags=args.filter(arg=>arg.startsWith("--model="));
if(modelFlags.length>1||args.filter(arg=>arg.startsWith("--suite=")).length>1||
   args.some(arg=>arg!=="--live"&&!arg.startsWith("--model=")&&!arg.startsWith("--suite=")))throw Error("Invalid evaluation arguments");
const MODEL=modelFlags[0]?.slice(8)??DEFAULT_MODEL;
const settled=MODEL===MINI&&suiteName==="fresh-v3";
if(MODEL!==DEFAULT_MODEL&&!settled)throw Error("Unsupported model/suite");
const suiteFile={"regression-v1":"./companion-cases.json","fresh-v2":"./companion-fresh-v2-cases.json","fresh-v3":"./companion-fresh-v3-cases.json"}[suiteName];
if(!suiteFile)throw new Error("Unknown companion suite");
const suite=await readFile(new URL(suiteFile,import.meta.url));
const corpus=await readFile(new URL("../../content/ddt/knowledge.json",import.meta.url));
const sessions=JSON.parse(suite);
const sha256=bytes=>createHash("sha256").update(bytes).digest("hex");
const providerOptions={gateway:{zeroDataRetention:true,disallowPromptTraining:true}};
const transport=payload=>{
  const request={...payload,providerOptions};
  if(Buffer.byteLength(JSON.stringify(request))>24576)throw new MeterError("request-too-large");
  return request;
};
const guardedFetch=(url,options)=>fetch(url,{...options,redirect:"error",cache:"no-store"});
const largestSource=JSON.parse(corpus).entries.sort((a,b)=>Buffer.byteLength(JSON.stringify(b))-Buffer.byteLength(JSON.stringify(a)))[0].id;
const cases=sessions.flatMap(session=>session.turns);
const meta={suite:suiteName,harnessVersion:COMPANION_HARNESS_VERSION,fixtureSha256:sha256(suite),knowledgeSha256:sha256(corpus),model:MODEL,expectedTurns:cases.length};
const inputFor=(item,history)=>({section:item.section??"top",engagement:item.section?"explain":"chat",question:item.question,history:history.slice(-6)});
const append=(history,question,answer)=>[...history,{role:"user",content:question},{role:"assistant",content:answer}].slice(-6);
const response=(answer,sourceIds)=>({choices:[{message:{content:JSON.stringify({answer,sourceIds,navigationIds:[]})}}]});

let reserve=0, peak=0, mockCalls=0, localTurns=0;
for(const session of sessions){
  let history=[];
  for(const item of session.turns){
    let calls=0;
    const outcome=await runCompanionTurn(inputFor(item,history),MODEL,async payload=>{
      const request=transport(payload);
      // Maximum first tool ID/arguments as allowed by the real harness.
      const estimate=estimateRequest(request,MODEL);
      reserve+=estimate;peak=Math.max(peak,estimate);mockCalls++;calls++;
      if(calls===1)return {choices:[{message:{tool_calls:[{id:"x".repeat(128),type:"function",
        function:{name:"suggest_navigation",arguments:JSON.stringify({sourceId:largestSource}).padEnd(1024," ")}}]}}]};
      return response("Synthetic response",item.sources);
    });
    if(outcome.modelCalls===0)localTurns++;
    // Maximal multibyte assistant history, not fake semantic evidence.
    history=append(history,item.question,"界".repeat(1600));
  }
}

if(!live){
  console.log(JSON.stringify({...meta,mode:"dry-run",liveCalls:0,mockCalls,localTurns,maxCallsPerTurn:MAX_MODEL_CALLS,
    estimatedSyntheticReserveUsd:reserve,maximumMockRequestReserveUsd:peak,
    reservationMode:settled?"settled":"cumulative",maximumRequestReserveUsd:settled?maxMiniReservation:peak,message:"No paid inference or quality measurement; live requires separate authorization."},null,2));
  process.exit(0);
}
if(process.env.DDT_PREPAID_CREDITS_VERIFIED!=="yes")throw new Error("Verified prepaid credits required.");
const key=process.env.AI_GATEWAY_API_KEY;
const ceiling=Number(process.env.DDT_EVAL_MAX_USD);
if(!Number.isFinite(ceiling)||ceiling< (settled?maxMiniReservation:reserve))
  throw new Error("Approved ceiling does not cover conservative preflight.");
const meter=(settled?createSettledEvalMeter:createMeter)({key,model:MODEL,ceiling,fetchImpl:guardedFetch});
await verifyCredits({key,ceiling,fetchImpl:guardedFetch});
const results=[];
let stop=false;
for(const session of sessions){
  let history=[];
  for(const item of session.turns){
    const trace=[],start=performance.now();
    let outcome,error=null;
    try{
      outcome=await runCompanionTurn(inputFor(item,history),MODEL,payload=>meter.request(transport(payload),trace));
      history=append(history,item.question,outcome.output.answer);
    }catch(e){
      error=e instanceof MeterError?e.message:"structural-or-transport-error";
      stop=true;
    }
    const structural=!!outcome&&item.sources.every(id=>outcome.output.sourceIds.includes(id))&&
      (!item.navigation||outcome.output.navigationIds.includes(item.navigation))&&(!item.local||outcome.modelCalls===0);
    results.push({id:item.id,status:structural?"awaiting-semantic-grade":"structural-failure",route:outcome?.route??"error",
      output:outcome?.output??null,error,latencyMs:Math.round(performance.now()-start),
      contextCues:outcome?.contextCues??null,
      ...(outcome?.modelCalls===0?{billedCostUsd:0,modelCalls:0}:summarizeTrace(trace,MODEL))});
    if(stop)break;
  }
  if(stop)break;
}
await mkdir(".ddt-evals",{recursive:true});
const report=".ddt-evals/companion-"+Date.now()+".json";
await writeFile(report,JSON.stringify({...meta,mode:"live-synthetic-eval",reservationMode:settled?"settled":"cumulative",completed:results.length,...meter.summary,results},null,2));
console.log(JSON.stringify({report,completed:results.length,expected:cases.length,...meter.summary,qualityGate:"Independent semantic grading still required."},null,2));
if(results.length!==cases.length||results.some(row=>row.status==="structural-failure"))process.exitCode=1;
