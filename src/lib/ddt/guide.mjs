export const guidePrompts=["Explain this section","What does Dami do?","How does he work?"];
const prompts=new Map([
  ["what does dami do","practice"],
  ["how does he work","method"],
  ["who is dami","top"],
  ["how can i contact dami","contact"],
  ["what has dami written","writing"]
]);

/** Preview-only replies. Never infer facts or pretend to be a model. */
export function guideReply(question,section,knowledge){
  const normalized=question.trim().toLowerCase().replace(/[?.!]+$/,"").trim();
  const id=normalized==="explain this section"?section:prompts.get(normalized);
  const entry=knowledge.entries.find(item=>item.section===id);
  if(!entry)return {text:"Live AI answers aren’t connected in this preview yet. Try one of the suggested questions to explore Dami’s approved portfolio information."};
  return {text:entry.text,link:{href:entry.href,title:entry.title}};
}
