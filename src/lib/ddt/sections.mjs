/**
 * The section is selected on engagement, not continuously during discussion.
 * Only registered sections can be selected; geometry is supplied by the UI.
 * @param {{id:string,top:number,bottom:number}[]} sections
 * @param {number} height
 * @param {number} headerBottom
 */
export function selectVisibleSection(sections,height,headerBottom=0){
  const valid=sections.filter(({id})=>["top","practice","method","contact"].includes(id));
  const start=Math.max(0,Math.min(headerBottom,height));
  const focus=start+(height-start)*0.45;
  const visible=valid.map(({id,top,bottom})=>({
    id,overlap:Math.max(0,Math.min(bottom,height)-Math.max(top,start)),
    contains:top<=focus&&bottom>focus
  })).filter(s=>s.overlap>0);
  return visible.sort((a,b)=>Number(b.contains)-Number(a.contains)||b.overlap-a.overlap)[0]?.id??"top";
}
