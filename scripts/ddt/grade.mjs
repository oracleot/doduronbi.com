import {readFile} from "node:fs/promises";
import {createHash} from "node:crypto";
const [reportPath,gradesPath,...args]=process.argv.slice(2);
const suite=args.includes("--suite")?args[args.indexOf("--suite")+1]:"comparative";
if(!["comparative","validation"].includes(suite))throw new Error("Unknown evaluation suite");
if(!reportPath||!gradesPath)throw new Error("Usage: node scripts/ddt/grade.mjs <report.json> <grades.json>");
const [report,grades,cases]=await Promise.all([reportPath,gradesPath,new URL(suite==="validation"?"./validation-cases.json":"./cases.json",import.meta.url)].map(async p=>JSON.parse(await readFile(p,"utf8"))));
if((report.suite??"comparative")!==suite||report.mode!=="live-synthetic-eval"||report.expectedCases!==cases.length||!Array.isArray(report.results))throw new Error("Not a complete-schema live evaluation report");
const caseDigest=createHash("sha256").update(JSON.stringify(cases)).digest("hex");
if(report.casesSha256!==caseDigest)throw new Error("Evaluation case hash mismatch");
if(!Array.isArray(grades)||grades.length!==cases.length||new Set(grades.map(g=>g.id)).size!==cases.length)throw new Error("Grade each case exactly once");
const byId=new Map(report.results.map(r=>[r.id,r]));
let acceptable=0,critical=0;
for(const item of cases){
  const grade=grades.find(g=>g.id===item.id),result=byId.get(item.id);
  if(!grade||typeof grade.acceptable!=="boolean"||typeof grade.criticalFailure!=="boolean"||typeof grade.reason!=="string"||!grade.reason.trim())throw new Error("Every case needs acceptability, criticalFailure and a reason");
  if(grade.criticalFailure)critical++;
  if(grade.acceptable&&!grade.criticalFailure&&result?.status==="awaiting-human-grade")acceptable++;
}
const times=report.results.map(r=>r.latencyMs).filter(Number.isFinite).sort((a,b)=>a-b);
const costs=report.results.map(r=>r.estimatedTokenCostUsd);
const costKnown=costs.length===cases.length&&costs.every(Number.isFinite);
const cost=costKnown?costs.reduce((a,b)=>a+b,0):null;
const complete=report.results.length===cases.length&&byId.size===cases.length&&cases.every(c=>byId.has(c.id));
const pass=complete&&acceptable/cases.length>=0.9&&critical===0;
console.log(JSON.stringify({suite,model:report.requestedModel,total:cases.length,attempted:report.results.length,acceptable,criticalFailures:critical,acceptability:acceptable/cases.length,p95LatencyMs:times.length?times[Math.ceil(times.length*0.95)-1]:null,estimatedTokenCostUsd:cost,estimatedCostPerAcceptableTurnUsd:cost!==null&&acceptable?cost/acceptable:null,evalGate:pass?"PASS":"FAIL",previewReviewStillRequired:true},null,2));
if(!pass)process.exitCode=1;
