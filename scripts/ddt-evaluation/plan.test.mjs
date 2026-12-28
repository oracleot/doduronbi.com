import {test} from "node:test";
import assert from "node:assert/strict";
import {plan} from "./plan.mjs";
test("only reviewed combinations are admitted",()=>{
  assert.equal(plan({model:"mini",suite:"paired",cap:"0.18"}).model,"openai/gpt-5.4-mini");
  assert.equal(plan({model:"nano",suite:"fresh",cap:"0.29"}).turns,20);
  assert.equal(plan({model:"nano",suite:"paired",cap:"0.06"}).turns,4);
  assert.equal(plan({model:"mini",suite:"fresh",cap:"0.18"}).settled,true);
  for(const p of [
    {model:"mini",suite:"fresh",cap:"0.180001"},
    {model:"gpt-other",suite:"paired",cap:"0.06"},
    {model:"nano",suite:"__proto__",cap:"0.06"},
    {model:"mini",suite:"paired",cap:"0.180001"},
    {model:"mini",suite:"paired",cap:"Infinity"},
    {model:"mini",suite:"paired",cap:"0"},
    {model:"mini",suite:"paired",cap:"0.18; echo nope"}
  ]) assert.throws(()=>plan(p));
});
