// Reviewed immutable candidate, separate from the deployed portfolio.
export const CANDIDATE = "cc57f4ea022d7adbbda1a06514686167af4d7b49";
export const KNOWLEDGE = "9ef878f33d7d44aa40a12a9ff959757478d8b7347fee8b6a1b071cad296f6a4f";
const suites = {
  paired: {fixture:"companion-paired-v3-cases.json",hash:"ad1a66f2e7d8183d93cf7cb1d2158ac40a96bcb7298022477bbb9e9d0f9cd4f4",turns:4},
  fresh: {fixture:"companion-fresh-v3-cases.json",hash:"2d10a41bce21aa9b72274accc8fa4172b010261780654f6007c18c8409e59492",turns:20}
};
const permitted = {"nano:paired":0.06,"mini:paired":0.18,"nano:fresh":0.29,"mini:fresh":0.18};
export function plan({model,suite,cap}) {
  const maximum = Object.hasOwn(permitted,model+":"+suite) && permitted[model+":"+suite];
  if (!maximum || !Object.hasOwn(suites,suite)) throw Error("Unsupported model/suite");
  if (typeof cap !== "string" || !/^0\.\d{1,6}$/.test(cap) || Number(cap)<=0 || Number(cap)>maximum)
    throw Error("Invalid or excessive run cap");
  const runner = suite==="paired" ? "eval-companion-paired.mjs" : "eval-companion.mjs";
  const args = suite==="paired" ? ["--model=openai/gpt-5.4-"+model] : ["--suite=fresh-v3","--model=openai/gpt-5.4-"+model];
  return {settled:model==="mini"&&suite==="fresh",model:"openai/gpt-5.4-"+model,suite,cap:Number(cap),runner:"scripts/ddt/"+runner,args,...suites[suite]};
}
