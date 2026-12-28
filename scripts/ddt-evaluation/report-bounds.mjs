const finiteNonnegative=value=>Number.isFinite(value)&&value>=0;
export const MAX_MINI_REQUEST_RESERVE=0.047616;
export function preflightWithinCap(result,cfg){
  if(!finiteNonnegative(result.estimatedSyntheticReserveUsd)||result.estimatedSyntheticReserveUsd===0)return false;
  if(!cfg.settled)return result.estimatedSyntheticReserveUsd<=cfg.cap;
  return result.reservationMode==="settled"&&
    result.maximumRequestReserveUsd===MAX_MINI_REQUEST_RESERVE&&
    finiteNonnegative(result.maximumMockRequestReserveUsd)&&
    result.maximumMockRequestReserveUsd<=MAX_MINI_REQUEST_RESERVE&&MAX_MINI_REQUEST_RESERVE<=cfg.cap;
}
export function reportWithinCap(report,cfg){
  if(!Array.isArray(report.results)||!finiteNonnegative(report.reservedUsd)||
    !finiteNonnegative(report.billedUsd)||report.billedUsd>cfg.cap||
    !Number.isSafeInteger(report.liveCalls)||report.liveCalls<0||report.liveCalls>cfg.turns*2)return false;
  if(!cfg.settled)return report.reservedUsd<=cfg.cap;
  return report.reservationMode==="settled"&&finiteNonnegative(report.pendingUsd)&&
    report.billedUsd+report.pendingUsd<=cfg.cap&&
    report.reservedUsd+1e-10>=report.billedUsd+report.pendingUsd&&typeof report.halted==="boolean";
}
export function assessReport(report,cfg){
  const structuralPasses=report.results.filter(r=>r.status==="awaiting-semantic-grade").length;
  const complete=report.completed===cfg.turns&&report.results.length===cfg.turns;
  const allReceipts=complete&&report.results.every(r=>finiteNonnegative(r.billedCostUsd));
  const sum=allReceipts?report.results.reduce((n,r)=>n+r.billedCostUsd,0):null;
  const receiptsVerified=allReceipts&&Math.abs(sum-report.billedUsd)<=1e-10&&
    (!cfg.settled||(report.pendingUsd===0&&report.halted===false));
  return {structuralPasses,complete,receiptsVerified};
}
