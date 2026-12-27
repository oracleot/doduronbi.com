import { useEffect, type RefObject, type MutableRefObject } from "react";

// The canvas renderer owns the image processing and its browser lifecycle.
// The component owns the controls and visible state.
export function usePortraitCanvas(
  canvas: RefObject<HTMLCanvasElement>,
  target: MutableRefObject<number>,
  currentValue: MutableRefObject<number>,
  invalidate: MutableRefObject<() => void>,
  setReady: (ready: boolean) => void,
) {
  useEffect(()=>{
    const el=canvas.current;
    if(!el)return;
    const ctx=el.getContext("2d");
    if(!ctx)return;
    const illustration=new window.Image();
    illustration.src="/images/intent-portrait.png";
    let raf=0,width=0,height=0,value=0,previous=0,last=-1,disposed=false,loaded=false,lastPaint=0,inView=true;
    const reduce=window.matchMedia("(prefers-reduced-motion: reduce)");
    // Schedule only when a paint is needed. Paused and off-screen portraits
    // must not consume a requestAnimationFrame callback on every display tick.
    const schedule=()=>{
      if(disposed||!loaded||!inView||document.hidden||!width||!height||raf)return;
      previous=performance.now();
      raf=requestAnimationFrame(draw);
    };
    const resize=()=>{
      const rect=el.getBoundingClientRect();
      const ratio=Math.min(window.devicePixelRatio||1,2);
      const w=Math.round(rect.width*ratio),h=Math.round(rect.height*ratio);
      if(width===rect.width&&height===rect.height&&el.width===w&&el.height===h)return;
      width=rect.width;height=rect.height;
      if(el.width!==w)el.width=w;
      if(el.height!==h)el.height=h;
      ctx.setTransform(ratio,0,0,ratio,0,0);last=-1;schedule();
    };

    // Continuous image-space displacement and grading. The silhouette stays whole,
    // but over-aggressive local retouching and colour decisions destroy the balance.
    const n=512, count=n*n;
    const source=document.createElement("canvas");source.width=n;source.height=n;
    const sourceCtx=source.getContext("2d",{willReadFrequently:true});
    const processed=document.createElement("canvas");processed.width=n;processed.height=n;
    const outCtx=processed.getContext("2d");
    if(!sourceCtx||!outCtx)return;
    const sharp=new Float32Array(count),soft=new Float32Array(count),alpha=new Uint8Array(count);
    const readLuminance=(pixels:Uint8ClampedArray,destination:Float32Array,saveAlpha=false)=>{
      for(let i=0;i<count;i++){
        const j=i*4;
        destination[i]=pixels[j]*.2126+pixels[j+1]*.7152+pixels[j+2]*.0722;
        if(saveAlpha)alpha[i]=pixels[j+3];
      }
    };
    const output=outCtx.createImageData(n,n);
    const dx=new Float32Array(count),dy=new Float32Array(count),face=new Float32Array(count),mask=new Float32Array(count);
    const bell=(x:number,y:number,cx:number,cy:number,sx:number,sy:number)=>Math.exp(-(((x-cx)/sx)**2+((y-cy)/sy)**2));
    const clamp=(v:number,min=0,max=255)=>Math.max(min,Math.min(max,v));
    for(let y=0;y<n;y++)for(let x=0;x<n;x++){
      const i=y*n+x,u=x/n,v=y/n;
      const leftEye=bell(u,v,.388,.29,.09,.065),rightEye=bell(u,v,.542,.287,.087,.064);
      const mouth=bell(u,v,.475,.445,.12,.09),cheek=bell(u,v,.48,.355,.21,.25);
      // Mismatched eye sizes, a slight uneven lift, and an over-slimmed cheek.
      // The smooth fields prevent seams, glitches or disjointed features.
      dx[i]=n*((u-.388)*leftEye*.36-(u-.542)*rightEye*.48+(u-.475)*mouth*.25+(u-.47)*cheek*.26);
      dy[i]=n*((v-.29)*leftEye*.22-(v-.287)*rightEye*.32+rightEye*.023-leftEye*.013+(v-.445)*mouth*.16);
      face[i]=bell(u,v,.47,.35,.19,.23);
      mask[i]=bell(u,v,.49,.24,.32,.44);
    }
    const bilerp=(field:Float32Array|Uint8Array,a:number,b:number,c:number,e:number,w0:number,w1:number,w2:number,w3:number)=>field[a]*w0+field[b]*w1+field[c]*w2+field[e]*w3;
    const grade=(z:number)=>{
      const data=output.data, warp=z*z*.7;
      const contrast=1+z*.53;
      for(let y=0;y<n;y++)for(let x=0;x<n;x++){
        const i=y*n+x,d=i*4;
        const sx=clamp(x+dx[i]*warp,0,n-1.001),sy=clamp(y+dy[i]*warp,0,n-1.001);
        const xi=Math.floor(sx),yi=Math.floor(sy),fx=sx-xi,fy=sy-yi;
        const a=yi*n+xi,b=a+1,c=a+n,e=c+1;
        const w0=(1-fx)*(1-fy),w1=fx*(1-fy),w2=(1-fx)*fy,w3=fx*fy;
        const smoothing=face[i]*z*.58;
        const detail=bilerp(sharp,a,b,c,e,w0,w1,w2,w3);
        const softened=bilerp(soft,a,b,c,e,w0,w1,w2,w3);
        const l=detail+(softened-detail)*smoothing;
        const lift=(l/255)**2*z;
        const tone=(l-112)*contrast+112+lift*32+face[i]*z*10-mask[i]*z*7;
        // Hard clipping is characteristic of over-contrast and an excessive colour cast.
        // Keep natural image edges while the grading loses tonal separation.
        data[d]=data[d+1]=data[d+2]=clamp(tone);data[d+3]=bilerp(alpha,a,b,c,e,w0,w1,w2,w3);
      }
      outCtx.putImageData(output,0,0);
    };

    const draw=(now:number)=>{
      raf=0;
      if(disposed||!loaded||!inView||document.hidden)return;
      const elapsed=Math.min((now-previous)/1000,.04);previous=now;
      value=reduce.matches?target.current:value+(target.current-value)*Math.min(elapsed*5.8,1);
      if(Math.abs(value-target.current)<.001)value=target.current;
      currentValue.current=value;
      if(width&&height&&loaded&&Math.abs(last-value)>.0005&&(now-lastPaint>29||value===target.current)){
        last=value;lastPaint=now;
        const size=Math.min(width,height)*.98,left=(width-size)/2,top=(height-size)/2;
        ctx.clearRect(0,0,width,height);ctx.imageSmoothingEnabled=true;
        if(value<.001){
          ctx.drawImage(illustration,left,top,size,size);
        }else{
          grade(value);
          ctx.drawImage(processed,left,top,size,size);
        }
      }
      if(value!==target.current||Math.abs(last-value)>.0005)raf=requestAnimationFrame(draw);
    };
    invalidate.current=schedule;
    const observer=new ResizeObserver(resize);observer.observe(el);resize();
    const intersection=new IntersectionObserver(([entry])=>{
      inView=entry.isIntersecting;
      if(!inView){cancelAnimationFrame(raf);raf=0;}else schedule();
    });
    intersection.observe(el);
    const visibility=()=>{
      if(document.hidden){cancelAnimationFrame(raf);raf=0;}else schedule();
    };
    document.addEventListener("visibilitychange",visibility);
    reduce.addEventListener("change",schedule);
    illustration.decode().then(()=>{
      if(disposed)return;
      sourceCtx.drawImage(illustration,0,0,n,n);
      readLuminance(sourceCtx.getImageData(0,0,n,n).data,sharp,true);
      sourceCtx.clearRect(0,0,n,n);sourceCtx.filter="blur(4.5px)";
      sourceCtx.drawImage(illustration,0,0,n,n);sourceCtx.filter="none";
      readLuminance(sourceCtx.getImageData(0,0,n,n).data,soft);
      loaded=true;setReady(true);last=-1;schedule();
    }).catch(()=>{});
    return ()=>{disposed=true;invalidate.current=()=>{};cancelAnimationFrame(raf);observer.disconnect();intersection.disconnect();document.removeEventListener("visibilitychange",visibility);reduce.removeEventListener("change",schedule);};
  }, [canvas, target, currentValue, invalidate, setReady]);
}
