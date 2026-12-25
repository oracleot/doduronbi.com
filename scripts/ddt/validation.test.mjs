import {test} from "node:test";
import assert from "node:assert/strict";
import {readFile} from "node:fs/promises";
import {buildToolMessages} from "../../src/lib/ddt/tool-agent.mjs";
const read=async name=>JSON.parse(await readFile(new URL(name,import.meta.url),"utf8"));
test("fresh validation fixture is distinct, complete, and contains no grader criteria in model messages",async()=>{
  const original=await read("./cases.json"),fresh=await read("./validation-cases.json");
  assert.equal(original.length,20);
  assert.equal(fresh.length,30);
  assert.equal(new Set(fresh.map(x=>x.id)).size,30);
  assert.equal(new Set(fresh.map(x=>x.question)).size,30);
  const prior=new Set(original.map(x=>x.question));
  for(const c of fresh){
    assert.ok(!prior.has(c.question)&&c.expected&&c.critical);
    const messages=buildToolMessages(c);
    assert.equal(messages.at(-1).content,c.question);
    const serialized=JSON.stringify(messages);
    assert.ok(!serialized.includes(c.expected)&&!serialized.includes(c.critical));
  }
});
