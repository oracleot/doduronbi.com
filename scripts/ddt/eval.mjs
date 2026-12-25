import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { buildMessages, parseAnswer, MODELS, KNOWLEDGE_VERSION, MAX_OUTPUT_TOKENS } from "../../src/lib/ddt/baseline.mjs";

const cases=JSON.parse(await readFile(new URL("./cases.json",import.meta.url),"utf8"));
const args=process.argv.slice(2);
const live=args.includes("--live");
const model=args.includes("--model")?args[args.indexOf("--model")+1]:MODELS[0];
if(!model||!MODELS.includes(model))throw new Error("Model must be selected from the frozen evaluation shortlist.");
const corpus=await readFile(new URL("../../content/ddt/knowledge.json",import.meta.url));
const digest=createHash("sha256").update(corpus).digest("hex");
const caseDigest=createHash("sha256").update(JSON.stringify(cases)).digest("hex");

if(!live){
  console.log(JSON.stringify({mode:"dry-run",model,knowledgeVersion:KNOWLEDGE_VERSION,knowledgeSha256:digest,casesSha256:caseDigest,cases:cases.length,liveCalls:0,message:"Run live only after independently verifying the authorized Gateway credit balance, no auto-reload, no paid telemetry and provider data handling. Dry run does not measure model quality."},null,2));
  process.exit(0);
}

// Deliberately operator-only. No website endpoint calls this runner; no retry,
// fallback model, automatic spend, credit purchase or credential provisioning.
// The operator must verify the team configuration independently before setting this flag.
if(process.env.DDT_PREPAID_CREDITS_VERIFIED!=="yes")throw new Error("Live eval refused: prepaid credits not verified.");
const apiKey=process.env.AI_GATEWAY_API_KEY;
if(!apiKey)throw new Error("Live eval refused: no approved Gateway key.");
const ceiling=Number(process.env.DDT_EVAL_MAX_USD);
if(!Number.isFinite(ceiling)||ceiling<=0||ceiling>.195)throw new Error("Set an independently reserved eval allowance between $0 and $0.195 (DDT_EVAL_MAX_USD).");
const prices={"openai/gpt-5.4-nano":[0.20,1.25],"zai/glm-4.7-flash":[0.07,0.40],"openai/gpt-5-nano":[0.05,0.40]};
const [inputPrice,outputPrice]=prices[model];
// Resume only the remaining cases from the first, recorded inference. No duplicate calls.
const checkpoint=JSON.parse(await readFile(new URL("./baseline-first-case.json",import.meta.url),"utf8"));
if(checkpoint.knowledgeSha256!==digest||checkpoint.casesSha256!==caseDigest||checkpoint.requestedModel!==model||checkpoint.results?.length!==1||checkpoint.results[0].id!==cases[0].id||checkpoint.results[0].usage?.is_byok!==false||!Number.isFinite(checkpoint.results[0].billedCostUsd))throw new Error("Frozen checkpoint mismatch.");
const results=[...checkpoint.results];
let reserved=checkpoint.reservedUsd;
let billed=checkpoint.results[0].billedCostUsd;
for(const item of cases.slice(1)){
  const messages=buildMessages(item);
  // Byte-count upper estimate + protocol headroom, doubled for uncertainty.
  // This is a conservative local estimate, not an exact provider billing cap.
  const estimate=2*((Buffer.byteLength(JSON.stringify(messages))+4096)*inputPrice+MAX_OUTPUT_TOKENS*outputPrice)/1e6;
  if(reserved+estimate>ceiling||billed+estimate>ceiling){console.log("Reserved allowance exhausted; stopping before next request.");break;}
  reserved+=estimate;
  const start=performance.now();
  try{
    const r=await fetch("https://ai-gateway.vercel.sh/v1/chat/completions",{
      method:"POST",
      headers:{Authorization:`Bearer ${apiKey}`,"content-type":"application/json"},
      body:JSON.stringify({model,messages,max_completion_tokens:MAX_OUTPUT_TOKENS,response_format:{type:"json_object"},reasoning:{effort:"low",exclude:true}}),
      signal:AbortSignal.timeout(30000)
    });
    const latencyMs=Math.round(performance.now()-start);
    if(!r.ok){results.push({id:item.id,status:"http-error",httpStatus:r.status,latencyMs});break;}
    const data=await r.json();
    const usage=data.usage??null;
    let output=null,error=null;
    try{output=parseAnswer(data.choices?.[0]?.message?.content);}catch(e){error=e.message;}
    const structuralPass=!!output&&(!item.requiredSource||output.sourceIds.includes(item.requiredSource))&&(!item.requiredNavigation||output.navigationIds.includes(item.requiredNavigation));
    results.push({id:item.id,status:structuralPass?"awaiting-human-grade":"structural-failure",latencyMs,requestedModel:model,servedModel:data.model??null,provider:data.provider??null,gatewayRequestId:data.id??null,usage,estimatedTokenCostUsd:usage?(usage.prompt_tokens*inputPrice+usage.completion_tokens*outputPrice)/1e6:null,output,error});
    if(!usage||!Number.isFinite(usage.prompt_tokens)||!Number.isFinite(usage.completion_tokens)){console.log("Usage unavailable; stopping.");break;}
    const row=results.at(-1);
    // The real Chat Completions response carries billing metadata; the separate
    // generation lookup can lag. Fail closed if source, cost, or surcharge cannot be verified.
    const cost=usage.cost;
    if(data.model!==model||usage.is_byok!==false||!Number.isFinite(cost)||cost<0||!Number.isFinite(usage.gateway_cost)||!Number.isFinite(usage.market_cost)||Math.abs(cost-usage.gateway_cost)>1e-10||cost-usage.market_cost>1e-10){row.billingVerified=false;console.log("Gateway response billing unverified; stopping.");break;}
    row.billedCostUsd=cost;row.billingEvidence="chat-completions-usage";billed+=cost;
    if(billed>ceiling||cost>estimate){row.billingVerified=false;console.log("Billing exceeds local estimate; stopping.");break;}
  }catch(e){results.push({id:item.id,status:"transport-error",latencyMs:Math.round(performance.now()-start),error:e.name});break;}
}
const report={mode:"live-synthetic-eval",date:new Date().toISOString(),knowledgeVersion:KNOWLEDGE_VERSION,knowledgeSha256:digest,casesSha256:caseDigest,requestedModel:model,expectedCases:cases.length,completedCases:results.length,reservedUsd:reserved,billedUsd:billed,results};
await mkdir(".ddt-evals",{recursive:true});
const path=`.ddt-evals/${model.replaceAll("/","-")}-${Date.now()}.json`;
await writeFile(path,JSON.stringify(report,null,2));
console.log(JSON.stringify({report:path,completed:results.length,expected:cases.length,liveCalls:results.length-1,qualityGate:"not graded; human review required",priorCases:1},null,2));
if(results.length!==cases.length||results.some(r=>r.status!=="awaiting-human-grade"||r.billingVerified===false||!Number.isFinite(r.billedCostUsd)))process.exitCode=1;
