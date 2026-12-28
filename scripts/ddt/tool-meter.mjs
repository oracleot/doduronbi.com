import {MODELS,MAX_OUTPUT_TOKENS} from "../../src/lib/ddt/baseline.mjs";
import {PORTFOLIO_TOOLS} from "../../src/lib/ddt/tool-agent.mjs";
const prices={"openai/gpt-5.4-mini":[0.75,4.50],"openai/gpt-5.4-nano":[0.20,1.25],"zai/glm-4.7-flash":[0.07,0.40],"openai/gpt-5-nano":[0.05,0.40]};
const meterModels=Object.freeze([...MODELS,"openai/gpt-5.4-mini"]);
const allowedToolNames = PORTFOLIO_TOOLS.map(t=>t.function.name);
const base="https://ai-gateway.vercel.sh/v1";

export class MeterError extends Error {
  constructor(code){super(code);this.name="MeterError";}
}
export function estimateRequest(payload, model=payload.model){
  if(!meterModels.includes(model)||payload.model!==model||payload.max_completion_tokens!==MAX_OUTPUT_TOKENS) throw new MeterError("invalid-request-bounds");
  const [inputPrice,outputPrice]=prices[model];
  return 2*((Buffer.byteLength(JSON.stringify(payload))+4096)*inputPrice+MAX_OUTPUT_TOKENS*outputPrice)/1e6;
}
export function receipt(usage){
  if(!usage || !Number.isSafeInteger(usage.prompt_tokens)||usage.prompt_tokens<0||
    !Number.isSafeInteger(usage.completion_tokens)||usage.completion_tokens<0||
    usage.is_byok!==false||!Number.isFinite(usage.cost)||usage.cost<0||
    !Number.isFinite(usage.gateway_cost)||!Number.isFinite(usage.market_cost)||
    Math.abs(usage.cost-usage.gateway_cost)>1e-10||usage.cost-usage.market_cost>1e-10) throw new MeterError("billing-unverified");
  return usage.cost;
}
export async function verifyCredits({key,ceiling,fetchImpl=fetch}){
  const response=await fetchImpl(base+"/credits",{headers:{Authorization:"Bearer "+key},signal:AbortSignal.timeout(20000)});
  if(!response.ok) throw new MeterError("credit-read-failed");
  const data=await response.json();
  const balance=Number(data.balance);
  if(!Number.isFinite(balance)||balance<ceiling+0.05||balance>10.50||data.token_pass?.remaining>0) throw new MeterError("credit-balance-unverified");
}
export function createMeter({key,model,ceiling,fetchImpl=fetch}){
  if(!key||!meterModels.includes(model)||!Number.isFinite(ceiling)||ceiling<=0||ceiling>.40)throw new MeterError("invalid-meter-bounds");
  let reserved=0,billed=0,liveCalls=0;
  return {
    get summary(){return {reservedUsd:reserved,billedUsd:billed,liveCalls};},
    async request(payload,trace){
      const estimate=estimateRequest(payload,model);
      if(reserved+estimate>ceiling||billed+estimate>ceiling) throw new MeterError("budget-exhausted");
      reserved+=estimate;
      liveCalls++;
      const start=performance.now();
      const row={estimateUsd:estimate,latencyMs:null,billedCostUsd:null,status:"attempted"};
      trace.push(row);
      let response;
      try{response=await fetchImpl(base+"/chat/completions",{method:"POST",headers:{Authorization:"Bearer "+key,"Content-Type":"application/json"},body:JSON.stringify(payload),signal:AbortSignal.timeout(30000)});}
      catch{row.status="transport-error";row.latencyMs=Math.round(performance.now()-start);throw new MeterError("transport-error");}
      if(!response.ok){row.status="http-error";row.httpStatus=response.status;row.latencyMs=Math.round(performance.now()-start);throw new MeterError("http-error");}
      let data;
      try{data=await response.json();}catch{row.status="invalid-json-response";row.latencyMs=Math.round(performance.now()-start);throw new MeterError("invalid-json-response");}
      row.latencyMs=Math.round(performance.now()-start);
      row.servedModel=data.model??null;
      row.provider=data.provider??null;
      row.usage=data.usage??null;
      try{
        const cost=receipt(data.usage);
        row.billedCostUsd=cost;
        billed+=cost;
        if(data.model!==model||cost>estimate||billed>ceiling)throw new MeterError("billing-or-model-mismatch");
      }catch(e){row.status="billing-unverified";throw e;}
      const toolCalls=data.choices?.[0]?.message?.tool_calls;
      row.toolsRequested=Array.isArray(toolCalls)?toolCalls.slice(0,4).map(c=>allowedToolNames.includes(c?.function?.name)?c.function.name:"unrecognized"):[];
      row.finishReason=data.choices?.[0]?.finish_reason??null;
      row.status="completed";
      return data;
    },
  };
}
export function summarizeTrace(trace,model){
  const [inputPrice,outputPrice]=prices[model];
  const known=trace.length>0&&trace.every(r=>Number.isFinite(r.usage?.prompt_tokens)&&Number.isFinite(r.usage?.completion_tokens));
  const usage=known?{
    prompt_tokens:trace.reduce((n,r)=>n+r.usage.prompt_tokens,0),
    completion_tokens:trace.reduce((n,r)=>n+r.usage.completion_tokens,0),
    completion_tokens_details:{reasoning_tokens:trace.reduce((n,r)=>n+(r.usage.completion_tokens_details?.reasoning_tokens??0),0)}
  }:null;
  const billedCostUsd=trace.length>0&&trace.every(r=>Number.isFinite(r.billedCostUsd))?trace.reduce((n,r)=>n+r.billedCostUsd,0):null;
  return {usage,estimatedTokenCostUsd:usage?(usage.prompt_tokens*inputPrice+usage.completion_tokens*outputPrice)/1e6:null,billedCostUsd,modelCalls:trace.length,toolCallCount:trace.reduce((n,r)=>n+(r.toolsRequested?.length??0),0)};
}
