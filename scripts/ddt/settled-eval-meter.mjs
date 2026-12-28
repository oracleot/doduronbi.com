import {createMeter,estimateRequest,MeterError} from "./tool-meter.mjs";
import {MAX_OUTPUT_TOKENS} from "../../src/lib/ddt/baseline.mjs";

export const MINI="openai/gpt-5.4-mini";
// Absolute maximum request bytes permitted by the frozen harness transport.
// Same 2x reserve and 4096 byte padding as the existing meter.
export const maxMiniReservation=2*((24576+4096)*0.75+MAX_OUTPUT_TOKENS*4.50)/1e6;

// This is evaluation-only. Reuse the existing meter to verify every receipt,
// but release the reservation difference after a verified completion.
// No retries or new calls after an uncertain request; the reserve stays held.
export function createSettledEvalMeter({key,model,ceiling,fetchImpl=fetch}) {
  if(!key||model!==MINI||!Number.isFinite(ceiling)||ceiling<=0||ceiling>.40)
    throw new MeterError("invalid-meter-bounds");
  let reserved=0,billed=0,pending=0,liveCalls=0,halted=false;
  return {
    get summary(){return {reservedUsd:reserved,billedUsd:billed,pendingUsd:pending,liveCalls,halted};},
    async request(payload,trace){
      if(halted||pending>0)throw new MeterError("meter-closed");
      if(Buffer.byteLength(JSON.stringify(payload))>24576)throw new MeterError("request-too-large");
      const estimate=estimateRequest(payload,model);
      const remaining=ceiling-billed;
      if(estimate>remaining){halted=true;throw new MeterError("budget-exhausted");}
      const inner=createMeter({key,model,ceiling:remaining,fetchImpl});
      pending=estimate;
      reserved+=estimate;
      liveCalls++;
      try{
        const response=await inner.request(payload,trace);
        const cost=inner.summary.billedUsd;
        if(!Number.isFinite(cost)||cost<0||cost>pending||billed+cost>ceiling)
          throw new MeterError("billing-or-model-mismatch");
        billed+=cost;
        pending=0;
        return response;
      }catch(error){
        halted=true;
        throw error;
      }
    }
  };
}
