import type { VisualStudy, VisualCard, Segment } from "./visual-study-types";

export function poster(ctx: CanvasRenderingContext2D, study: VisualStudy, atlas: HTMLImageElement) {
  const family = getComputedStyle(document.body).fontFamily;
  const ink = "#162541", purple = "#572498", blue = "#164fae", green = "#09734d";
  ctx.scale(2, 2);
  function box(x:number,y:number,w:number,h:number,fill="#fff") {
    ctx.beginPath();
    ctx.roundRect(x,y,w,h,14);
    ctx.fillStyle=fill;
    ctx.fill();
    ctx.strokeStyle="#d6def0";
    ctx.stroke();
  }
  function label(value:string,x:number,y:number,w:number,size=20,color=ink,rtl=false) {
    ctx.font="800 "+size+"px "+family;
    ctx.direction=rtl?"rtl":"ltr";
    ctx.textAlign=rtl?"right":"left";
    ctx.textBaseline="middle";
    ctx.fillStyle=color;
    ctx.fillText(value,rtl?x+w:x,y,w);
  }
  function illustration(tile:number,x:number,y:number,size:number){
    const w=atlas.width/study.atlas.columns,h=atlas.height/study.atlas.rows;
    ctx.drawImage(atlas,tile%study.atlas.columns*w,Math.floor(tile/study.atlas.columns)*h,w,h,x,y,size,size);
  }
  function heading(x:number,y:number,w:number,title:string,color=purple){
    box(x,y,w,44,color);
    label(title,x+15,y+23,w-30,22,"white",true);
  }
  function side(cards:VisualCard[],x:number,title:string,color:string){
    heading(x,89,272,title);
    const step=640/cards.length;
    cards.forEach(({en,fa,tile},i)=>{
      const y=140+i*step;
      box(x,y,272,step-6);
      illustration(tile,x+6,y+(step-66)/2,60);
      label(en,x+74,y+step/2-16,186,20,color);
      label(fa,x+74,y+step/2+12,186,18,ink,true);
    });
  }
  function formula(parts:Segment[],x:number,y:number){
    ctx.font="800 22px "+family;
    const width=parts.reduce((sum,p)=>sum+ctx.measureText(p.text).width,0);
    ctx.save();
    ctx.translate(x,y);
    ctx.scale(Math.min(1,326/width),1);
    let offset=0;
    for(const part of parts){
      const w=ctx.measureText(part.text).width;
      if(part.tone==="variable") box(offset,-17,w+2,32,"#ffedbe");
      label(part.text,offset,0,w+1,22,part.tone==="fixed"?blue:"#a44709");
      offset+=w;
    }
    ctx.restore();
  }
  const slides=study.slides;
  const vocabulary=slides.flatMap(s=>s.kind==="vocabulary"?s.cards:[]);
  const chunks=slides.flatMap(s=>s.kind==="chunks"?s.cards:[]);
  const story=slides.flatMap(s=>s.kind==="story"?s.cards:[]);
  const patterns=slides.filter(s=>s.kind==="pattern");
  const review=slides.flatMap(s=>s.kind==="review"?s.exercises:[])[0];
  ctx.fillStyle="#f8f8ff";
  ctx.fillRect(0,0,1536,1024);
  box(18,14,1500,64,purple);
  label(study.title.split(" · ")[0],42,47,670,32,"white");
  label("ویس "+study.lessonId+"   •   "+study.title.split(" · ").at(-1),740,47,750,31,"white",true);
  side(vocabulary.slice(0,8),18,"واژه‌های تصویری",green);
  side(chunks.slice(0,8),1246,"عبارت‌های پرکاربرد",ink);
  heading(302,89,932,"الگوهای اصلی مکالمه    •    Patterns",blue);
  const step=588/patterns.length;
  patterns.forEach((s,i)=>{
    const y=140+i*step;
    box(302,y,932,step-6);
    box(302,y,390,step-6,["#e2edff","#ffe4ee","#dcf6e8","#fff1cc","#eee6ff"][i%5]);
    box(313,y+step/2-20,34,34,blue);
    label(String(i+1),324,y+step/2-2,22,19,"white");
    formula(s.formula,354,y+step/2-19);
    label(s.title,354,y+step/2+15,322,19,ink,true);
    s.examples.slice(0,2).forEach((ex,j)=>{
      const mid=y+(step-6)*(j+.5)/2;
      label(ex.parts.map(p=>p.text).join(""),705,mid,285,18);
      label(ex.fa,998,mid,222,17,ink,true);
    });
  });
  box(302,730,932,44,"#dcf6e8");
  label("بخش آبی را نگه دار و به‌جای قسمت نارنجی یک عبارت تازه بگذار.",315,753,900,20,green,true);
  heading(18,785,1500,"داستان تصویری    •    مکالمه را با صدای بلند تمرین کن",blue);
  const col=1508/story.length;
  story.forEach((c,i)=>{
    const x=18+i*col;
    box(x,835,col-8,143);
    illustration(c.tile,x+col/2-40,840,72);
    label(String(i+1),x+12,857,38,19,blue);
    label(c.en,x+10,932,col-30,18);
    label(c.fa,x+10,960,col-30,17,ink,true);
  });
  if(review){
    label(review.prompt,22,1001,740,20,purple);
    label("مرور سریع    •    "+review.fa,770,1001,740,20,purple,true);
  }
}
