import {execFileSync} from "node:child_process";
import {readFileSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
import {pathToFileURL} from "node:url";
import {preflightWithinCap,reportWithinCap,assessReport} from "./report-bounds.mjs";

const CANDIDATE="fb156fef8a9948a781a5ac0ba02163f012f170e7";
const METER="cc57f4ea022d7adbbda1a06514686167af4d7b49";
const KNOWLEDGE="9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f";
const model="openai/gpt-5.4-mini";
const MAX_CAP=.08;
const live=process.argv.slice(2).join(" ")==="--live";
if(process.argv.length>2&&!live)throw Error("Unexpected arguments");
const rawCap=process.env.EVAL_CAP??"0.08";
const cap=Number(rawCap);
if(!/^0\.\d{1,6}$/.test(rawCap)||!Number.isFinite(cap)||cap<=0||cap>MAX_CAP)throw Error("Invalid cap");
const hash=bytes=>createHash("sha256").update(bytes).digest("hex");
const rev=dir=>execFileSync("git",["rev-parse","HEAD"],{cwd:resolve(dir),encoding:"utf8"}).trim();
if(rev("candidate")!==CANDIDATE||rev("meter")!==METER)throw Error("Unapproved candidate or meter");
const corpus=readFileSync("candidate/content/ddt/knowledge.json");
if(hash(corpus)!==KNOWLEDGE)throw Error("Frozen knowledge mismatch");
const fixture=readFileSync(new URL("./voice-cases.json",import.meta.url));
const cases=JSON.parse(fixture);
if(cases.length!==6||new Set(cases.map(c=>c.id)).size!==6)throw Error("Unexpected voice suite");
const {runCompanionTurn}=await import(pathToFileURL(resolve("candidate/src/lib/ddt/companion-agent.mjs")));
const {estimateRequest,verifyCredits,summarizeTrace,MeterError}=await import(pathToFileURL(resolve("meter/scripts/ddt/tool-meter.mjs")));
const {createSettledEvalMeter,maxMiniReservation}=await import(pathToFileURL(resolve("meter/scripts/ddt/settled-eval-meter.mjs")));
const largest=JSON.parse(corpus).entries.sort((a,b)=>Buffer.byteLength(JSON.stringify(b))-Buffer.byteLength(JSON.stringify(a)))[0].id;
const cfg={cap,settled:true,turns:cases.length};
const transport=payload=>{
  const request={...payload,providerOptions:{gateway:{zeroDataRetention:true,disallowPromptTraining:true}}};
  if(Buffer.byteLength(JSON.stringify(request))>24576)throw new MeterError("request-too-large");
  return request;
};
const input=item=>({section:"top",engagement:"chat",question:item.question,history:[]});
const meta={candidate:CANDIDATE,meter:METER,model,suite:"voice-v1",fixtureSha256:hash(fixture),knowledgeSha256:KNOWLEDGE,expectedTurns:cases.length,reservationMode:"settled"};
let reserve=0,peak=0,mockCalls=0,localTurns=0;
for(const item of cases){
  let count=0;
  const outcome=await runCompanionTurn(input(item),model,async payload=>{
    const estimate=estimateRequest(transport(payload),model);
    reserve+=estimate;peak=Math.max(peak,estimate);mockCalls++;
    if(++count===1)return {choices:[{message:{tool_calls:[{id:"x".repeat(128),type:"function",function:{
      name:"suggest_navigation",arguments:JSON.stringify({sourceId:largest}).padEnd(1024," ")}}]}}]};
    return {choices:[{message:{content:JSON.stringify({answer:"Synthetic response",sourceIds:item.sources,navigationIds:[]})}}]};
  });
  if(outcome.modelCalls===0)localTurns++;
  if(!!item.local!==(outcome.modelCalls===0))throw Error("Unexpected route "+item.id);
}
const preflight={...meta,liveCalls:0,mockCalls,localTurns,estimatedSyntheticReserveUsd:reserve,
  maximumMockRequestReserveUsd:peak,maximumRequestReserveUsd:maxMiniReservation,capUsd:cap};
if(!preflightWithinCap(preflight,cfg))throw Error("Preflight exceeds approved bounds");
console.log(JSON.stringify({...preflight,mode:"dry-run"},null,2));
if(!live)process.exit(0);
const key=process.env.AI_GATEWAY_API_KEY;
if(!key)throw Error("Evaluation credential unavailable");
const guardedFetch=(url,options)=>fetch(url,{...options,redirect:"error",cache:"no-store"});
await verifyCredits({key,ceiling:cap,fetchImpl:guardedFetch});
const meter=createSettledEvalMeter({key,model,ceiling:cap,fetchImpl:guardedFetch});
const results=[];
for(const item of cases){
  const trace=[],start=performance.now();
  let outcome,error=null;
  try{outcome=await runCompanionTurn(input(item),model,payload=>meter.request(transport(payload),trace));}
  catch(e){error=e instanceof MeterError?e.message:"structural-or-transport-error";}
  const expectedNavigation=item.navigation??[];
  const structural=!!outcome&&item.sources.every(id=>outcome.output.sourceIds.includes(id))&&
    (!item.noSources||outcome.output.sourceIds.length===0)&&
    JSON.stringify(outcome.output.navigationIds)===JSON.stringify(expectedNavigation)&&
    !!item.local===(outcome.modelCalls===0);
  results.push({id:item.id,question:item.question,rubric:item.rubric,requiredSources:item.sources,
    status:structural?"awaiting-semantic-grade":"structural-failure",
    route:outcome?.route??"error",output:outcome?.output??null,error,
    latencyMs:Math.round(performance.now()-start),
    ...(outcome?.modelCalls===0?{billedCostUsd:0,modelCalls:0}:summarizeTrace(trace,model))});
  if(error)break;
}
const report={...meta,mode:"live-synthetic-eval",completed:results.length,...meter.summary,results};
const boundsVerified=reportWithinCap(report,cfg);
const {structuralPasses,complete,receiptsVerified}=assessReport(report,cfg);
console.log(JSON.stringify({...report,boundsVerified,structuralPasses,complete,receiptsVerified,
  semanticGrade:"Human review required; no automatic semantic pass."},null,2));
if(!boundsVerified||!complete||!receiptsVerified||structuralPasses!==cfg.turns)process.exitCode=1;
