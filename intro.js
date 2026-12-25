/* V34 — V19 cinematic run unchanged; refined head-to-logo return. */
(()=>{
'use strict';
const overlay=document.getElementById('goatIntro'),canvas=document.getElementById('introCanvas');if(!overlay||!canvas)return;
const ctx=canvas.getContext('2d'),target=document.querySelector('#siteHeader .brand-mark');
const BG='#08090c',RED='#f53932',clamp=x=>Math.max(0,Math.min(1,x)),ease=x=>{x=clamp(x);return x*x*(3-2*x)},mix=(a,b,t)=>a+(b-a)*t;
const sources={"logo": "assets/goat_intro/original_logo.png", "mark": "assets/goat_intro/flight_logo.png", "classic": ["assets/goat_intro/frame_01_clear.webp", "assets/goat_intro/frame_02_clear.webp", "assets/goat_intro/frame_03_clear.webp", "assets/goat_intro/frame_04_clear.webp", "assets/goat_intro/frame_05_clear.webp", "assets/goat_intro/frame_06_clear.webp"]};
const configs={classic:{holds:[.50,.50,.50,.52,.52,.58],head:[[267,228],[277,223],[287,221],[301,223],[313,228],[320,236],[326,242],[334,250],[331,255],[324,254],[313,252],[305,263],[292,283],[277,275],[281,255],[293,246],[306,237],[298,233],[286,226],[274,226]]}};
// Original square PNG's negative-space vertices. Additional points are collinear.
const corners=[[452,424],[440,475],[517,616],[509,630],[480,598],[417,701],[283,701]];
const lerpP=(a,b,t)=>[mix(a[0],b[0],t),mix(a[1],b[1],t)];
const edge=(i,t)=>lerpP(corners[i],corners[(i+1)%corners.length],t);
const cut=[edge(0,0),edge(0,.25),edge(0,.5),edge(0,.75),edge(1,0),edge(1,.34),edge(1,.68),edge(2,0),edge(3,0),edge(3,.5),edge(4,0),edge(4,.45),edge(5,0),edge(6,0),edge(6,.16),edge(6,.33),edge(6,.53),edge(6,.72),edge(6,.87),edge(6,.95)];
const key='morphioCinematicProductionV34';let W,H,D,playing=false,raf=0,chosen='classic',startAt=0,oldOpacity='',logo,mark,classic;
const load=src=>new Promise((res,rej)=>{let im=new Image();im.onload=()=>res(im);im.onerror=rej;im.src=src});
const ready=Promise.all([load(sources.logo),load(sources.mark),Promise.all(sources.classic.map(load))]).then(a=>{[logo,mark,classic]=a});ready.catch(()=>{});
function resize(){W=innerWidth;H=innerHeight;D=Math.max(1,Math.min(devicePixelRatio||1,2,3840/W,2160/H));canvas.width=Math.round(W*D);canvas.height=Math.round(H*D);ctx.setTransform(D,0,0,D,0,0);ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality="high"}addEventListener('resize',resize);resize();
function alpha(a,fn){if(a<=0)return;ctx.save();ctx.globalAlpha*=clamp(a);fn();ctx.restore()}
function clear(a=1){ctx.clearRect(0,0,W,H);ctx.fillStyle=`rgba(8,9,12,${a})`;ctx.fillRect(0,0,W,H)}
function area(){let s=Math.min(W,H,1080);return {s,x:(W-s)/2,y:(H-s)/2}}
function box(){let {s,x,y}=area();return {x:x+193*s/1080,y:y+377*s/1080,w:694*s/1080,h:326*s/1080}}
function exact(a=1){let {s,x,y}=area();alpha(a,()=>ctx.drawImage(logo,x,y,s,s))}
function path(points){ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.closePath()}
function shape(points,a,fill=RED){alpha(a,()=>{path(points);ctx.fillStyle=fill;ctx.fill()})}
function dest(){let {s,x,y}=area();return cut.map(([u,v])=>[x+u*s/1080,y+v*s/1080])}
function litContour(a){alpha(a,()=>{let pts=dest();path(pts);ctx.strokeStyle=RED;ctx.lineWidth=Math.max(1,area().s/500);ctx.shadowColor=RED;ctx.shadowBlur=12;ctx.stroke()})}
function imageBox(im){let z=Math.min(W*.96/im.width,H*.91/im.height);return {x:(W-im.width*z)/2,y:(H-im.height*z)/2,w:im.width*z,h:im.height*z,z}}
function image(im,a=1){const b=imageBox(im);alpha(a,()=>ctx.drawImage(im,b.x,b.y,b.w,b.h));return b}
function runState(t){
  let arr=classic, holds=configs[chosen].holds, i=0, v=Math.max(0,t);
  while(i<arr.length-1 && v>=holds[i]){v-=holds[i++]}
  const hold=holds[i]||0.5;
  const trans=Math.min(0.16, hold*0.34);
  let blend=0;
  if(i<arr.length-1 && v>hold-trans){ blend=ease((v-(hold-trans))/trans); }
  return {current:arr[i], next:arr[Math.min(i+1,arr.length-1)], blend, index:i};
}
function drawRunState(state){
  const b=imageBox(state.current);
  alpha(1,()=>ctx.drawImage(state.current,b.x,b.y,b.w,b.h));
  if(state.blend>0 && state.index < classic.length-1){
    alpha(state.blend,()=>ctx.drawImage(state.next,b.x,b.y,b.w,b.h));
  }
}
function length(){return configs[chosen].holds.reduce((a,b)=>a+b,0)}
function ending(u){
 const im=classic.at(-1),b=imageBox(im),from=configs[chosen].head.map(([x,y])=>[b.x+x*b.z*3,b.y+y*b.z*3]);
 const smoother=x=>{x=clamp(x);return x*x*x*(10+x*(-15+6*x))};
 const isolate=smoother(u/.68),flat=smoother((u-.26)/.52);
 // Fade the surroundings first, with the actual head pixels remaining in their original position.
 if(u<.78){
   image(im,1-isolate);
   ctx.save();path(from);ctx.clip();ctx.drawImage(im,b.x,b.y,b.w,b.h);ctx.restore();
   shape(from,flat,'#ed302b');return;
 }
 // Move and reshape continuously, using the original cutout's vertices as the sole endpoint.
 const p=smoother((u-.78)/1.48),to=dest();
 const pts=from.map((q,i)=>lerpP(q,to[i],p));
 const shade=smoother((u-.78)/1.48),color=`rgb(${Math.round(mix(237,245,shade))},${Math.round(mix(48,57,shade))},${Math.round(mix(43,50,shade))})`;
 // A completed filled cutout precedes the M. As the real M becomes visible, the
 // temporary fill darkens and disappears in place rather than moving past the notch.
 const reveal=smoother((u-2.12)/.66),vanish=smoother((u-2.24)/.54);
 exact(reveal);shape(pts,1-vanish,color);
}
function treatment(t){const end=length();if(t<end){drawRunState(runState(t));return}ending(t-end)}
function finish(){if(!playing)return;playing=false;cancelAnimationFrame(raf);overlay.hidden=true;document.body.classList.remove('intro-active');if(target)target.style.opacity=oldOpacity;try{sessionStorage.setItem(key,'1')}catch(_){}}
function render(t){
 const end=length()+2.80,hold=.65,flight=1.12,settle=.12;clear();
 if(t<end){treatment(t);return}if(t<end+hold){exact();return}
 const elapsed=t-end-hold,p=clamp(elapsed/flight),q=ease(p);clear(1-ease(p/.94));
 const b=box(),r=target?.getBoundingClientRect();if(!r||!r.width||!r.height){finish();return}
 // Header and flying mark are the same transparent original-art crop.
 const scale=Math.min(r.width/mark.naturalWidth,r.height/mark.naturalHeight),dw=mark.naturalWidth*scale,dh=mark.naturalHeight*scale;
 const x=r.left+(r.width-dw)/2,y=r.top+(r.height-dh)/2;
 const w=b.w*Math.pow(dw/b.w,q),h=b.h*Math.pow(dh/b.h,q),cx=mix(b.x+b.w/2,x+dw/2,q),cy=mix(b.y+b.h/2,y+dh/2,q);
 // Keep the moving mark opaque. Only hand off after its rectangle matches the header.
 target.style.opacity=p>=1?'1':'0';alpha(1-ease((elapsed-flight)/settle),()=>ctx.drawImage(mark,cx-w/2,cy-h/2,w,h));
 if(elapsed>=flight+settle)finish();
}
function tick(now){if(!playing)return;render((now-startAt)/1000);if(playing)raf=requestAnimationFrame(tick)}
async function play(){if(playing)return;const gate=window.morphioIntroGate;try{await ready}catch(_){overlay.hidden=true;gate?.release(true);return}if(playing||gate?.cancelled)return;playing=true;resize();oldOpacity=target?.style.opacity||'';if(target)target.style.opacity='0';overlay.hidden=false;document.body.classList.add('intro-active');startAt=performance.now();render(0);gate?.release();raf=requestAnimationFrame(tick)}
document.addEventListener('keydown',e=>{if(e.key==='Escape')finish()});let seen=false;try{seen=sessionStorage.getItem(key)==='1'}catch(_){};if(!matchMedia('(prefers-reduced-motion: reduce)').matches&&!seen)play();else window.morphioIntroGate?.release(true);
})();
