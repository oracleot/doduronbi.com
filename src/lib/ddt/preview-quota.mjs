// Server-only transport for the protected preview. No transcript or raw IP is stored.
// All keys share a stable Redis hash tag; the ledger is operator-initialized,
// non-expiring, and cannot be recreated by application code.
export const LEDGER_KEY="ddt:preview:{ddt-preview-v1}:ledger";
export const RATE_GLOBAL_KEY="ddt:preview:{ddt-preview-v1}:rate:global";
const RATE_PREFIX="ddt:preview:{ddt-preview-v1}:rate:visitor:";
export const COMPANION_LEDGER_KEY="ddt:companion:{ddt-companion-v1}:ledger";
const COMPANION_GLOBAL_KEY="ddt:companion:{ddt-companion-v1}:rate:global";
const COMPANION_RATE_PREFIX="ddt:companion:{ddt-companion-v1}:rate:visitor:";
export const GLOBAL_RATE=12;
export const VISITOR_RATE=4;
export const RATE_SECONDS=60;
export class QuotaError extends Error{
  constructor(code){super(code);this.name="QuotaError";}
}
// A missing, malformed, halted or mismatched ledger never authorizes spending.
// Integer microdollars avoid floating point increments and budget drift.
const LEDGER_GUARD=`
local cap=tonumber(redis.call('HGET',KEYS[1],'capMicros'))
local reserved=tonumber(redis.call('HGET',KEYS[1],'reservedMicros'))
local billed=tonumber(redis.call('HGET',KEYS[1],'verifiedBilledMicros'))
local pending=redis.call('HGET',KEYS[1],'pending')
local halted=redis.call('HGET',KEYS[1],'halted')
local reservedCalls=tonumber(redis.call('HGET',KEYS[1],'reservedCalls'))
local verifiedCalls=tonumber(redis.call('HGET',KEYS[1],'verifiedCalls'))
local function whole(n) return n and n>=0 and n==math.floor(n) end
if not whole(cap) or cap<1 or cap~=tonumber(ARGV[1]) or not whole(reserved) or reserved>cap or not whole(billed) or billed>reserved or pending==false or halted~='0' or not whole(reservedCalls) or not whole(verifiedCalls) or verifiedCalls>reservedCalls then return 'ledger-unavailable' end
if pending=='' and verifiedCalls~=reservedCalls then return 'ledger-unavailable' end
if pending~='' and reservedCalls~=verifiedCalls+1 then return 'ledger-unavailable' end
`;
export const RATE_SCRIPT=LEDGER_GUARD+`
local global=tonumber(redis.call('GET',KEYS[2]) or '0')
local visitor=tonumber(redis.call('GET',KEYS[3]) or '0')
if not whole(global) or not whole(visitor) then return 'ledger-unavailable' end
if redis.call('EXISTS',KEYS[2])==1 and redis.call('TTL',KEYS[2])<0 then return 'ledger-unavailable' end
if redis.call('EXISTS',KEYS[3])==1 and redis.call('TTL',KEYS[3])<0 then return 'ledger-unavailable' end
if global>=tonumber(ARGV[2]) or visitor>=tonumber(ARGV[3]) then return 'rate-limited' end
if redis.call('INCR',KEYS[2])==1 then redis.call('EXPIRE',KEYS[2],tonumber(ARGV[4])) end
if redis.call('INCR',KEYS[3])==1 then redis.call('EXPIRE',KEYS[3],tonumber(ARGV[4])) end
return 'ok'
`;
export const RESERVE_SCRIPT=LEDGER_GUARD+`
local amount=tonumber(ARGV[2])
local owner=ARGV[3]
if not whole(amount) or amount<1 or owner=='' then return 'ledger-unavailable' end
-- Serialize paid requests. A crash/unknown response leaves the durable lock
-- intact, so no future model request proceeds pending operator reconciliation.
if pending~='' then return 'pending-reconciliation' end
if reserved+amount>cap then return 'budget-exhausted' end
redis.call('HINCRBY',KEYS[1],'reservedMicros',amount)
redis.call('HINCRBY',KEYS[1],'reservedCalls',1)
redis.call('HSET',KEYS[1],'pending',owner,'pendingMicros',amount)
return 'ok'
`;
export const SETTLE_SCRIPT=LEDGER_GUARD+`
local cost=tonumber(ARGV[2])
local amount=tonumber(redis.call('HGET',KEYS[1],'pendingMicros'))
if pending=='' or pending~=ARGV[3] or not whole(amount) or amount<1 or not whole(cost) or cost>amount or billed+cost>reserved then return 'receipt-unverified' end
redis.call('HINCRBY',KEYS[1],'verifiedBilledMicros',cost)
redis.call('HINCRBY',KEYS[1],'verifiedCalls',1)
redis.call('HSET',KEYS[1],'pending','','pendingMicros',0)
return 'ok'
`;
function checkedInteger(n){return Number.isSafeInteger(n)&&n>=0;}
export function quotaFromCommand({command,capMicros,namespace="preview"}){
  if(!["preview","companion"].includes(namespace))throw new QuotaError("ledger-unavailable");
  const [ledger,global,visitorPrefix]=namespace==="companion"
    ? [COMPANION_LEDGER_KEY,COMPANION_GLOBAL_KEY,COMPANION_RATE_PREFIX]
    : [LEDGER_KEY,RATE_GLOBAL_KEY,RATE_PREFIX];
  if(typeof command!=="function"||!checkedInteger(capMicros)||capMicros<1||capMicros>1000000)throw new QuotaError("ledger-unavailable");
  const evaluate=async(script,keys,args)=>{
    let result;
    try{result=await command(["EVAL",script,String(keys.length),...keys,...args.map(String)]);}
    catch{throw new QuotaError("ledger-unavailable");}
    if(result!=="ok")throw new QuotaError(["rate-limited","budget-exhausted","pending-reconciliation","receipt-unverified"].includes(result)?result:"ledger-unavailable");
  };
  return {
    admit(visitor){
      if(!/^[a-f0-9]{64}$/.test(visitor))throw new QuotaError("ledger-unavailable");
      return evaluate(RATE_SCRIPT,[ledger,global,visitorPrefix+visitor],[capMicros,GLOBAL_RATE,VISITOR_RATE,RATE_SECONDS]);
    },
    reserve(micros,owner){
      if(!checkedInteger(micros)||micros<1||!/^[0-9a-f-]{36}$/.test(owner))throw new QuotaError("ledger-unavailable");
      return evaluate(RESERVE_SCRIPT,[ledger],[capMicros,micros,owner]);
    },
    settle(micros,owner){
      if(!checkedInteger(micros)||!/^[0-9a-f-]{36}$/.test(owner))throw new QuotaError("receipt-unverified");
      return evaluate(SETTLE_SCRIPT,[ledger],[capMicros,micros,owner]);
    }
  };
}
export function createRedisQuota({url,token,capMicros,fetchImpl=fetch,namespace="preview"}){
  let u;try{u=new URL(url);}catch{throw new QuotaError("ledger-unavailable");}
  if(u.protocol!=="https:"||!u.hostname.endsWith(".upstash.io")||u.username||u.password||u.port||u.pathname!=="/"||u.search||u.hash||typeof token!=="string"||!token.trim())throw new QuotaError("ledger-unavailable");
  return quotaFromCommand({capMicros,namespace,command:async args=>{
    const r=await fetchImpl(u.origin,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(args),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(4000)});
    if(!r.ok)throw new QuotaError("ledger-unavailable");
    const data=await r.json();
    if(data.error||typeof data.result!=="string")throw new QuotaError("ledger-unavailable");
    return data.result;
  }});
}
