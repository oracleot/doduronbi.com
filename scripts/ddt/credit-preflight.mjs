// One-off synthetic evaluation preflight. Never log credentials or team balance.
const key=process.env.AI_GATEWAY_API_KEY;
if(!key)throw new Error("Evaluation key missing; no request made.");
const base="https://ai-gateway.vercel.sh/v1";
const headers={Authorization:"Bearer "+key,"Content-Type":"application/json"};
const read=async(path)=>{
  const r=await fetch(base+path,{headers,signal:AbortSignal.timeout(20000)});
  if(!r.ok)throw new Error("Gateway read failed: HTTP "+r.status);
  return r.json();
};
if(process.env.DDT_PREPAID_CREDITS_VERIFIED!=="yes")throw new Error("Prepaid balance not independently verified; stop.");
const before=await read("/credits");
const b=Number(before.balance), used=Number(before.total_used);
if(!Number.isFinite(b)||!Number.isFinite(used)||b<.25||b>10.50||before.token_pass?.remaining>0)throw new Error("Prepaid credit balance not within approved range; stop before inference.");
console.log(JSON.stringify({preflight:"passed",creditAvailable:true,mode:"continuation",priorCanaryCostUsd:0.0000095,priorCaseCostUsd:0.0003324}));
