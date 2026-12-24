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
const before=await read("/credits");
const b=Number(before.balance), used=Number(before.total_used);
if(!Number.isFinite(b)||!Number.isFinite(used)||b<0||b>5||before.token_pass?.remaining>0)throw new Error("Free credit state cannot be verified; stop.");
// The team was verified as free tier, auto-reload disabled, valid payment method
// confirmed by owner. The first request activates credit if no prior usage.
if(b===0&&used!==0)throw new Error("No available credits; stop without making a request.");
const canary=await fetch(base+"/chat/completions",{
 method:"POST",headers,body:JSON.stringify({model:"openai/gpt-5.4-nano",messages:[{role:"user",content:"Reply with OK."}],max_completion_tokens:64,reasoning:{effort:"low",exclude:true}}),signal:AbortSignal.timeout(30000)
});
if(!canary.ok)throw new Error("Canary failed: HTTP "+canary.status+"; no further inference.");
const data=await canary.json();
if(!data.id||!data.usage)throw new Error("Canary receipt missing; no further inference.");
let generation=null;
for(let i=0;i<8;i++){
  const r=await fetch(base+"/generation?id="+encodeURIComponent(data.id),{headers,signal:AbortSignal.timeout(15000)});
  if(r.ok){generation=(await r.json()).data;break;}
  if(r.status!==404)throw new Error("Canary receipt lookup failed: HTTP "+r.status);
  await new Promise(resolve=>setTimeout(resolve,2000));
}
if(!generation||generation.is_byok!==false||!Number.isFinite(Number(generation.total_cost))||Number(generation.total_cost)>.005||Number(generation.surcharge_cost??0)!==0)throw new Error("Canary billing could not be verified.");
const after=await read("/credits");
const balance=Number(after.balance);
if(!(balance>=.25&&balance<=5))throw new Error("Insufficient verified free-credit balance; no suite calls.");
console.log(JSON.stringify({preflight:"passed",creditAvailable:true,canaryCostUsd:Number(generation.total_cost),provider:generation.provider_name,model:generation.model}));
