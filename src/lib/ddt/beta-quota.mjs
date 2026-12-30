// DDT public beta-only budget. Never share the owner-preview ledger.
import {QuotaError} from "./preview-quota.mjs";
export const BETA_CAP_MICROS=1000000;
export const BETA_EXTENSION=Object.freeze({
  startsAt:1798240148, previousEndsAt:1798844948,
  endsAt:1801440000, capMicros:3000000,
});
const safe=n=>Number.isSafeInteger(n)&&n>=0;
export function validBetaWindow(startsAt,endsAt,capMicros,allowExtension=true){
  if(!safe(startsAt)||!safe(endsAt)||endsAt<=startsAt)return false;
  if(capMicros===BETA_CAP_MICROS&&endsAt-startsAt<=604800)return true;
  return allowExtension&&startsAt===BETA_EXTENSION.startsAt&&
    endsAt===BETA_EXTENSION.endsAt&&capMicros===BETA_EXTENSION.capMicros;
}
export const BETA_LEDGER="ddt:beta:{ddt-beta-v1}:ledger";
const PREFIX="ddt:beta:{ddt-beta-v1}:rate:";
export const BETA_RATES=Object.freeze([12,4,4,120,20,12]);
const COMMON=`
local cap=tonumber(redis.call('HGET',KEYS[1],'capMicros'))
local starts=tonumber(redis.call('HGET',KEYS[1],'startsAt'))
local ends=tonumber(redis.call('HGET',KEYS[1],'endsAt'))
local reserved=tonumber(redis.call('HGET',KEYS[1],'reservedMicros'))
local billed=tonumber(redis.call('HGET',KEYS[1],'verifiedBilledMicros'))
local pending=redis.call('HGET',KEYS[1],'pending')
local pendingMicros=tonumber(redis.call('HGET',KEYS[1],'pendingMicros'))
local halted=redis.call('HGET',KEYS[1],'halted')
local reservedCalls=tonumber(redis.call('HGET',KEYS[1],'reservedCalls'))
local verifiedCalls=tonumber(redis.call('HGET',KEYS[1],'verifiedCalls'))
local function whole(n) return n and n>=0 and n==math.floor(n) and n<9007199254740991 end
local function allowedWindow()
 return (cap==${BETA_CAP_MICROS} and ends-starts<=604800) or
  (cap==${BETA_EXTENSION.capMicros} and starts==${BETA_EXTENSION.startsAt} and ends==${BETA_EXTENSION.endsAt})
end
if not whole(cap) or cap~=tonumber(ARGV[1]) or not whole(starts) or not whole(ends) or starts~=tonumber(ARGV[2]) or ends~=tonumber(ARGV[3]) or ends<=starts or not allowedWindow() or not whole(reserved) or not whole(billed) or not whole(pendingMicros) or billed+pendingMicros>reserved or billed+pendingMicros>cap or pending==false or (halted~='0' and halted~='1') or not whole(reservedCalls) or not whole(verifiedCalls) then return 'ledger-unavailable' end
if pending=='' and (pendingMicros~=0 or verifiedCalls~=reservedCalls) then return 'ledger-unavailable' end
if pending~='' and (pendingMicros<1 or reservedCalls~=verifiedCalls+1) then return 'ledger-unavailable' end
`;
const OPEN=COMMON+`
local now=tonumber(redis.call('TIME')[1])
if halted~='0' then return 'ledger-unavailable' end
if now<starts or now>=ends then return 'beta-ended' end
`;
export const BETA_ADMIT=OPEN+`
-- Check every counter before changing any. Never expire the cost ledger.
for i=2,7 do
  local value=tonumber(redis.call('GET',KEYS[i]) or '0')
  local max=tonumber(ARGV[i+2])
  if not whole(value) or not whole(max) or (redis.call('EXISTS',KEYS[i])==1 and redis.call('TTL',KEYS[i])<0) then return 'ledger-unavailable' end
  if value>=max then return 'rate-limited' end
end
for i=2,7 do
  if redis.call('INCR',KEYS[i])==1 then redis.call('EXPIRE',KEYS[i],i<5 and 60 or 86400) end
end
return 'ok'
`;
export const BETA_RESERVE=OPEN+`
local amount=tonumber(ARGV[4])
local owner=ARGV[5]
if not whole(amount) or amount<1 or owner=='' then return 'ledger-unavailable' end
-- A single unknown request blocks all further paid calls. Verified receipts
-- release only the unused worst-case allowance; lifetime reservations remain.
if pending~='' then return 'pending-reconciliation' end
if billed+amount>cap then return 'budget-exhausted' end
redis.call('HINCRBY',KEYS[1],'reservedMicros',amount)
redis.call('HINCRBY',KEYS[1],'reservedCalls',1)
redis.call('HSET',KEYS[1],'pending',owner,'pendingMicros',amount)
return 'ok'
`;
export const BETA_SETTLE=COMMON+`
local cost=tonumber(ARGV[4])
if pending=='' or pending~=ARGV[5] or not whole(cost) or cost>pendingMicros or billed+cost>cap then return 'receipt-unverified' end
-- Allow an already admitted request to settle after expiration or an operator
-- halt. This never grants further admission and never clears an unknown receipt.
redis.call('HINCRBY',KEYS[1],'verifiedBilledMicros',cost)
redis.call('HINCRBY',KEYS[1],'verifiedCalls',1)
redis.call('HSET',KEYS[1],'pending','','pendingMicros',0)
return 'ok'
`;
// Operator-only, one-time migration: original tuple and settled ledger required.
// Reject stale callers, halted meters and unresolved reservations. Change only
// the two approved fields; all historical receipts and rate keys survive.
export const BETA_EXTEND=COMMON+`
if cap~=${BETA_CAP_MICROS} or starts~=${BETA_EXTENSION.startsAt} or ends~=${BETA_EXTENSION.previousEndsAt} then return 'ledger-unavailable' end
if halted~='0' or pending~='' or pendingMicros~=0 or reservedCalls~=verifiedCalls or redis.call('TTL',KEYS[1])~=-1 then return 'ledger-unavailable' end
redis.call('HSET',KEYS[1],'capMicros',${BETA_EXTENSION.capMicros},'endsAt',${BETA_EXTENSION.endsAt})
return 'ok'
`;
const hash=value=>typeof value==="string"&&/^[a-f0-9]{64}$/.test(value);
export function betaQuotaFromCommand({command,startsAt,endsAt,capMicros=BETA_CAP_MICROS}){
  if(typeof command!=="function"||!validBetaWindow(startsAt,endsAt,capMicros))throw new QuotaError("ledger-unavailable");
  const evalScript=async(script,keys,args)=>{
    let result;
    try{result=await command(["EVAL",script,String(keys.length),...keys,...[capMicros,startsAt,endsAt,...args].map(String)]);}
    catch{throw new QuotaError("ledger-unavailable");}
    if(result!=="ok")throw new QuotaError(["rate-limited","budget-exhausted","pending-reconciliation","receipt-unverified","beta-ended"].includes(result)?result:"ledger-unavailable");
  };
  return {
    admit(ip,session){
      if(!hash(ip)||!hash(session))throw new QuotaError("ledger-unavailable");
      return evalScript(BETA_ADMIT,[BETA_LEDGER,PREFIX+"global:minute",PREFIX+"ip:minute:"+ip,PREFIX+"session:minute:"+session,PREFIX+"global:day",PREFIX+"ip:day:"+ip,PREFIX+"session:day:"+session],BETA_RATES);
    },
    reserve(micros,owner){
      if(!safe(micros)||micros<1||!/^[0-9a-f-]{36}$/.test(owner))throw new QuotaError("ledger-unavailable");
      return evalScript(BETA_RESERVE,[BETA_LEDGER],[micros,owner]);
    },
    settle(micros,owner){
      if(!safe(micros)||!/^[0-9a-f-]{36}$/.test(owner))throw new QuotaError("receipt-unverified");
      return evalScript(BETA_SETTLE,[BETA_LEDGER],[micros,owner]);
    }
  };
}
export function createBetaQuota({url,token,startsAt,endsAt,capMicros,fetchImpl=fetch}){
  let u;try{u=new URL(url);}catch{throw new QuotaError("ledger-unavailable");}
  if(u.protocol!=="https:"||!u.hostname.endsWith(".upstash.io")||u.username||u.password||u.port||u.pathname!=="/"||u.search||u.hash||typeof token!=="string"||!token.trim())throw new QuotaError("ledger-unavailable");
  return betaQuotaFromCommand({startsAt,endsAt,capMicros,command:async args=>{
    const r=await fetchImpl(u.origin,{method:"POST",headers:{Authorization:"Bearer "+token,"Content-Type":"application/json"},body:JSON.stringify(args),redirect:"error",cache:"no-store",signal:AbortSignal.timeout(4000)});
    if(!r.ok)throw new QuotaError("ledger-unavailable");
    const result=await r.json();
    if(result.error||typeof result.result!=="string")throw new QuotaError("ledger-unavailable");
    return result.result;
  }});
}

