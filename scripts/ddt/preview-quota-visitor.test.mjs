import test from "node:test";
import assert from "node:assert/strict";
import {createRedisQuota} from "../../src/lib/ddt/preview-quota.mjs";

test("preview and companion admission use distinct per-visitor keys",async()=>{
  for(const namespace of ["preview","companion"]){
    const calls=[];
    const quota=createRedisQuota({
      url:"https://synthetic.upstash.io",token:"fake",capMicros:100000,namespace,
      fetchImpl:async(_url,options)=>{
        calls.push(JSON.parse(options.body));
        return Response.json({result:"ok"});
      }
    });
    const first="a".repeat(64), second="b".repeat(64);
    await quota.admit(first);
    await quota.admit(second);
    const base=namespace==="preview"?"ddt:preview:{ddt-preview-v1}":"ddt:companion:{ddt-companion-v1}";
    assert.equal(calls[0][4],base+":rate:global");
    assert.equal(calls[1][4],calls[0][4]);
    assert.equal(calls[0][5],base+":rate:visitor:"+first);
    assert.equal(calls[1][5],base+":rate:visitor:"+second);
  }
});
