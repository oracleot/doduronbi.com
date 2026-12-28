import {execFileSync,spawnSync} from "node:child_process";
import {readFileSync,readdirSync} from "node:fs";
import {createHash} from "node:crypto";
import {resolve} from "node:path";
import {CANDIDATE,KNOWLEDGE,plan} from "./plan.mjs";

const cfg=plan({model:process.env.EVAL_MODEL,suite:process.env.EVAL_SUITE,cap:process.env.EVAL_CAP});
const live=process.argv.slice(2).join(" ")==="--live";
if(process.argv.length>2&&!live)throw Error("Unexpected arguments");
if(live&&cfg.suite==="fresh")throw Error("Fresh live gate closed: require reviewed paired semantic pass first");
const cwd=resolve("candidate");
const hash=file=>createHash("sha256").update(readFileSync(resolve(cwd,file))).digest("hex");
if(execFileSync("git",["rev-parse","HEAD"],{cwd,encoding:"utf8"}).trim()!==CANDIDATE)
  throw Error("Unapproved candidate");
if(hash("content/ddt/knowledge.json")!==KNOWLEDGE||hash("scripts/ddt/"+cfg.fixture)!==cfg.hash)
  throw Error("Frozen data mismatch");
const cleanEnv={...process.env};
delete cleanEnv.AI_GATEWAY_API_KEY;
delete cleanEnv.DDT_PREPAID_CREDITS_VERIFIED;
delete cleanEnv.DDT_EVAL_MAX_USD;
const check=spawnSync(process.execPath,[cfg.runner,...cfg.args],{cwd,env:cleanEnv,encoding:"utf8",timeout:30000});
if(check.status!==0)throw Error("Preflight failed");
const result=JSON.parse(check.stdout);
if(result.model!==cfg.model||result.expectedTurns!==cfg.turns||result.liveCalls!==0||
   result.fixtureSha256!==cfg.hash||result.knowledgeSha256!==KNOWLEDGE||
   !Number.isFinite(result.estimatedSyntheticReserveUsd)||result.estimatedSyntheticReserveUsd<=0||
   result.estimatedSyntheticReserveUsd>cfg.cap)throw Error("Preflight exceeds approved bounds");
console.log(JSON.stringify({candidate:CANDIDATE,...result,capUsd:cfg.cap},null,2));
if(!live)process.exit(0);
if(!process.env.AI_GATEWAY_API_KEY)throw Error("Evaluation credential unavailable");
const paid=spawnSync(process.execPath,[cfg.runner,...cfg.args,"--live"],{cwd,encoding:"utf8",timeout:300000,
  env:{...cleanEnv,AI_GATEWAY_API_KEY:process.env.AI_GATEWAY_API_KEY,
    DDT_PREPAID_CREDITS_VERIFIED:"yes",DDT_EVAL_MAX_USD:String(cfg.cap)}});
if(paid.stdout)console.log(paid.stdout);
const dir=resolve(cwd,".ddt-evals");
let reports=[];
try{reports=readdirSync(dir).filter(name=>/^companion-(paired-)?\d+\.json$/.test(name));}catch{}
if(reports.length!==1)throw Error("Live report missing or ambiguous; do not retry");
const report=JSON.parse(readFileSync(resolve(dir,reports[0]),"utf8"));
if(report.model!==cfg.model||report.fixtureSha256!==cfg.hash||report.knowledgeSha256!==KNOWLEDGE||
  !Array.isArray(report.results)||!Number.isFinite(report.reservedUsd)||report.reservedUsd<0||report.reservedUsd>cfg.cap||
  !Number.isFinite(report.billedUsd)||report.billedUsd<0||report.billedUsd>cfg.cap)throw Error("Unverified report bounds");
const structuralPasses=report.results.filter(r=>r.status==="awaiting-semantic-grade").length;
const complete=report.completed===cfg.turns&&report.results.length===cfg.turns;
const receiptsVerified=complete&&report.results.every(r=>Number.isFinite(r.billedCostUsd)&&r.billedCostUsd>=0);
console.log(JSON.stringify({candidate:CANDIDATE,model:cfg.model,suite:cfg.suite,
  structuralPasses,completed:report.completed,expected:cfg.turns,
  verifiedBilledUsd:report.billedUsd,reservedUsd:report.reservedUsd,
  billingStatus:receiptsVerified?"verified":"partial-or-unverified",
  semanticGrade:"Independent reviewer required; no automatic semantic pass."},null,2));
console.log(JSON.stringify(report,null,2)); // Only frozen synthetic fixtures; no visitor data.
if(paid.status!==0||!complete||!receiptsVerified||structuralPasses!==cfg.turns)process.exitCode=1;
