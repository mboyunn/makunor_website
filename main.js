
/* makunor — UI and self-contained offline WebGL fallback.
   The primary PBR renderer is in three-engine.js and loads real authored GLB meshes.
   The fallback renders triangles from those very same GLBs when network modules are unavailable.
 */
(()=>{
 'use strict';
 const $=id=>document.getElementById(id);
 const story=$('story'), hero=$('hero'),stageCopy=$('stageCopy'),stageKicker=$('stageKicker'),stageTitle=$('stageTitle'),stageDescription=$('stageDescription'),stageNumber=$('stageNumber'),stageFoot=$('stageFoot'),featureControls=$('featureControls'),featureDetail=$('featureDetail'),progressFill=$('progressFill'),modelState=$('modelState'),aiNodes=$('aiNodes'),scrollCue=$('scrollCue'),sceneCaption=$('sceneCaption'),header=$('siteHeader'),fallbackCanvas=$('fallback3D'),fallbackLogo=$('fallbackLogo');
 const RED='#e4473f';
 const t=s=>window.morphioI18n?window.morphioI18n.t(s):s;
 const formatVoltage=value=>{
   const digits=value.toFixed(2);
   return (document.documentElement.lang==='en'?digits:digits.replace('.',','))+' V';
 };
 const chapters=[
  {kicker:'',title:'Understand the machine',desc:'Every machine depends on components working together. Replacing even one can affect electrical signals, communication, mechanical interfaces and system behavior.',foot:''},
  {kicker:'',title:'When the original part is no longer an option',desc:'Components become obsolete, unavailable or too expensive to replace. The machine may still have years of productive life ahead of it.',foot:''},
  {kicker:'',title:"Understand what changes",desc:"makunor analyzes machine documentation, component datasheets and operating requirements to identify what changes with a replacement and how those differences could affect the system.",foot:''},
  {kicker:'',title:"Compare before you buy",desc:"Compare alternatives against the same machine. See which could fit directly, which need changes, where requirements conflict and what still needs checking.",foot:''},
  {kicker:'',title:"Adapt the interface",desc:"Here the new sensor uses a different voltage range. The simulation triples its signal and checks whether the output stays within the controller’s 3.3 V limit.",foot:''},
  {kicker:'',title:"Test before connecting the replacement",desc:"We’re designing makunor hardware to emulate supported replacement signals so engineers can check how the machine responds before connecting the actual part.",foot:''},
  {kicker:'',title:"Find a way to make it work",desc:"makunor identifies potential solutions to compatibility challenges, from software configuration and mechanical adjustments to signal adaptation and protocol translation. Where needed, Makunor hardware could remain in the system as a permanent compatibility layer.",foot:''},
  {kicker:'',title:"A bridge between generations of equipment",desc:'We’re developing configurable hardware to emulate component behavior, adapt supported interfaces and measure how the system responds.',foot:''},
  {kicker:'',title:"Inside the module",desc:'A configurable hardware platform designed to emulate component behavior, bridge electrical and communication interfaces, execute verification tests and support real-time adaptation between industrial equipment.',foot:''},
  {kicker:'',title:"Turn engineering findings into tests",desc:'makunor’s AI drafts a verification plan for the machine, replacement and proposed adaptations. Engineers review each test, its sources and any missing acceptance criteria.',foot:''},
  {kicker:'',title:"Verify again after installation",desc:"With the actual part installed, engineers would repeat the relevant tests under operating conditions and compare measurements with the predictions and earlier emulation.",foot:''},
  {kicker:'',title:"From assumptions to evidence",desc:"The planned report brings source pages, calculations, test results and open questions together. The engineer responsible for the machine makes the final decision.",foot:''}
 ];
 const features={
  hardware:[['io','Signal I/O','The module would measure, generate and adapt supported voltage and current signals.'],['core','Local logic','Approved conversions and test sequences would run locally within limits set by the engineer.'],['guard','Safeguards','Planned safeguards include fault detection, limit monitoring and independent output protection.']],
  ai:[['docs','Investigation','Review the machine’s requirements alongside datasheets, wiring diagrams and cited source pages.'],['match','Comparison','Compare candidates side by side and see what engineering work each would require.'],['evidence','Verification','Review what to test, how to measure it and which limits still need confirmation.']]
 };
 const state={progress:0,chapter:0,selected:'io',family:'hardware',yaw:0,pitch:0,voltage:.55,threeReady:false,reduced:matchMedia('(prefers-reduced-motion: reduce)').matches};
 window.morphioSceneState=state;
 const mix=(a,b,t)=>a+(b-a)*t;
 const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
 const smooth=(a,b,v)=>{const x=clamp((v-a)/(b-a));return x*x*(3-2*x)};
 window.morphioSmooth=smooth;
 function getCamera(progress){
  const keys=[
   [0,[7.30,5.35,9.35],[0,3.35,-.64],40],
   [3,[6.70,4.10,8.50],[0,2.10,-.64],39],
   [5,[6.25,3.79,7.88],[0,1.98,-.59],38],
   [5.9,[4.10,2.83,4.95],[.05,1.82,-.06],37],
   [6.65,[2.40,2.12,3.40],[.05,1.62,.25],36],
   [7.15,[1.75,1.98,2.70],[-.06,1.65,.50],37],
   [8.15,[2.05,2.00,3.00],[.31,1.67,.49],37],
   [9.30,[2.10,1.96,3.10],[.12,1.68,.46],39],
   [11,[2.20,2.08,3.25],[.14,1.70,.46],39]
  ];
  let i=0;for(;i<keys.length-2&&progress>keys[i+1][0];i++);
  const A=keys[i],B=keys[i+1];const t=smooth(A[0],B[0],progress);
  const eye=A[1].map((v,j)=>mix(v,B[1][j],t));const target=A[2].map((v,j)=>mix(v,B[2][j],t));
  const yaw=state.yaw*smooth(6.55,7.1,progress),pitch=state.pitch*smooth(6.55,7.1,progress);
  const dx=eye[0]-target[0],dy=eye[1]-target[1],dz=eye[2]-target[2];
  const cos=Math.cos(yaw),sin=Math.sin(yaw);
  eye[0]=target[0]+dx*cos-dz*sin;eye[2]=target[2]+dx*sin+dz*cos;eye[1]=target[1]+dy+pitch;
  let fov=mix(A[3],B[3],t);
  if(innerWidth<=760){
    const mobile=smooth(5.65,6.78,progress);
    const late=smooth(7.65,8.4,progress);
    const mobileEye=[mix(1.86,2.08,late),mix(2.13,2.14,late),mix(4.10,4.55,late)];
    const mobileAim=[mix(.35,.49,late),mix(1.03,1.05,late),.45];
    for(let j=0;j<3;j++){eye[j]=mix(eye[j],mobileEye[j],mobile);target[j]=mix(target[j],mobileAim[j],mobile)}
    const aiMove=smooth(8.55,9.30,progress);
    const aiEye=[2.35,2.12,5.20],aiAim=[.90,1.05,.45];
    for(let j=0;j<3;j++){eye[j]=mix(eye[j],aiEye[j],aiMove);target[j]=mix(target[j],aiAim[j],aiMove)}
    // Allow both ends of the signal path to fit narrow portrait screens.
    const aspect=innerWidth/Math.max(1,innerHeight);
    const framing=clamp(.79/aspect,1,1.9);
    const fitted=360/Math.PI*Math.atan(Math.tan(fov*Math.PI/360)*framing);
    fov=mix(fitted,46,mobile);
  }
  // Screen-space lift only: original camera pose and perspective are untouched.
  const lift=(innerWidth<=760?.07:.18)*(1-smooth(.65,2.5,progress));
  return {eye,target,fov,lift};
 }
 window.morphioGetCamera=getCamera;

 // Labels are screen-space overlays anchored to known meshes in the factory GLB.
 // They remain visible even if a browser cannot import the optional Three.js renderer.
 const factoryLabelsEl=$('factoryCallouts');
 const calloutDefs=[
   {key:'Sensor',anchor:[-2.45,2.45,1.02],id:'calloutSensor'},
   {key:'Bridge',anchor:[.35,1.83,.90],id:'calloutBridge'},
   {key:'Plc',anchor:[2.72,2.12,-.22],id:'calloutPlc'}
 ];
 function projectFactoryPoint(point,cam,W,H){
   const forward=cam.target.map((v,i)=>v-cam.eye[i]);
   const normalize=v=>{const l=Math.hypot(...v)||1;return v.map(x=>x/l)};
   const f=normalize(forward),r=normalize([-f[2],0,f[0]]),u=normalize([r[1]*f[2]-r[2]*f[1],r[2]*f[0]-r[0]*f[2],r[0]*f[1]-r[1]*f[0]]);
   const v=point.map((x,i)=>x-cam.eye[i]);
   const dep=f.reduce((a,x,i)=>a+x*v[i],0);
   if(dep<=.05)return null;
   const scale=H/(2*Math.tan(cam.fov*Math.PI/360));
   return {x:W/2+v.reduce((a,x,i)=>a+x*r[i],0)*scale/dep,y:H*(.5-cam.lift)-v.reduce((a,x,i)=>a+x*u[i],0)*scale/dep};
 }
 function updateFactoryCallouts(){
   if(!factoryLabelsEl)return;
   const p=state.progress,W=innerWidth,H=innerHeight,mobile=W<=760;
   // V63: labels appear on a single scroll step (chapter 3, the module in place).
   const visibility=smooth(2.92,3.10,p)*(1-smooth(3.30,3.44,p));
   const mobileVisibility=visibility,mismatchMask=1,waveMask=1;
   const opacity=(mobile?mobileVisibility:visibility)*mismatchMask*waveMask;
   factoryLabelsEl.style.opacity=opacity.toFixed(3);
   factoryLabelsEl.classList.toggle('is-visible',opacity>.012);
   if(opacity<=.012)return;
   const cam=getCamera(p),svg=$('factoryCalloutLines');
   if(svg)svg.setAttribute('viewBox',`0 0 ${W} ${H}`);
   for(const item of calloutDefs){
     const box=$(item.id),line=$('callout'+item.key+'Line'),pin=$('callout'+item.key+'Pin');
     const active=item.key!=='Bridge'||p>2.62;
     box.style.opacity=active?'1':'0';
     if(mobile){if(line)line.setAttribute('d','');if(pin)pin.style.opacity='0';continue;}
     const q=projectFactoryPoint(item.anchor,cam,W,H);
     if(!q||!active||q.x<0||q.x>W||q.y<0||q.y>H){box.style.opacity='0';if(line)line.setAttribute('d','');if(pin)pin.style.opacity='0';continue;}
     const bw=W<=1080?165:184,bh=78;
     let x,y;
     if(item.key==='Sensor'){x=Math.max(W>=1100?485:410,W*.36,q.x+48);y=q.y-108;}
     else if(item.key==='Bridge'){x=Math.max(W*.40,q.x+36);y=q.y+65;}
     else{x=q.x+48;y=q.y-112;}
     x=clamp(x,16,W-bw-16);y=clamp(y,145,H-bh-65);
     box.style.left=Math.round(x)+'px';box.style.top=Math.round(y)+'px';
     if(line){const endpointX=q.x<x?x-5:x+bw+5,endpointY=y+bh*.47;const midX=q.x+(endpointX-q.x)*.52;
       line.setAttribute('d',`M ${q.x.toFixed(1)} ${q.y.toFixed(1)} L ${midX.toFixed(1)} ${endpointY.toFixed(1)} L ${endpointX.toFixed(1)} ${endpointY.toFixed(1)}`)}
     if(pin){pin.setAttribute('cx',q.x.toFixed(1));pin.setAttribute('cy',q.y.toFixed(1));pin.style.opacity='1';}
   }
 }
 // Update labels with the same camera as the 3D scene, also during viewport resizing.
 window.morphioRefreshFactoryCallouts=updateFactoryCallouts;

 // Signal story: first the dashed mismatch at the wire gap, then a live monitor
 // linked to the existing, unchanged 3× voltage mapping slider.
 const signalVisuals=$('signalVisuals'), mismatchVisual=$('mismatchVisual'), mismatchPath=$('mismatchPath'),
  mismatchPinA=$('mismatchPinA'),mismatchPinB=$('mismatchPinB'), mismatchCaption=$('mismatchCaption'),
  waveMonitor=$('waveMonitor'),waveCanvas=$('waveCanvas'),waveStatus=$('waveStatus'),waveSubstatus=$('waveSubstatus');
 const waveCtx=waveCanvas.getContext('2d');
 const signalSmooth=(a,b,p)=>smooth(a,b,p);
 // Exact projective mapping of the waveform's flat plane into screen space.
 function cssProjectiveQuad(q,w,h){
   const [p0,p1,p2,p3]=q;
   const dx1=p1.x-p2.x,dx2=p3.x-p2.x,dx3=p0.x-p1.x+p2.x-p3.x;
   const dy1=p1.y-p2.y,dy2=p3.y-p2.y,dy3=p0.y-p1.y+p2.y-p3.y;
   const det=dx1*dy2-dx2*dy1;
   let g=0,k=0;
   if(Math.abs(det)>1e-6){
     g=(dx3*dy2-dx2*dy3)/det;
     k=(dx1*dy3-dx3*dy1)/det;
   }
   const a=p1.x-p0.x+g*p1.x,b=p3.x-p0.x+k*p3.x,c=p0.x;
   const d=p1.y-p0.y+g*p1.y,e=p3.y-p0.y+k*p3.y,f=p0.y;
   const vals=[a/w,d/w,0,g/w,b/h,e/h,0,k/h,0,0,1,0,c,f,0,1];
   return 'matrix3d('+vals.map(v=>v.toFixed(9)).join(',')+')';
 }
 let waveRunning=true;
 function updateSignalVisuals(time=0){
   if(!signalVisuals)return;
   const p=state.progress,W=innerWidth,H=innerHeight;
   const cam=getCamera(p);
   const mismatchAlpha=signalSmooth(1.46,1.80,p)*(1-signalSmooth(2.70,3.04,p));
   // Mesh-derived free cable endpoints from assets/factory.glb (world-space).
   // BLUE: lower output cable end at the metal gland (~0.80, 1.07, 0.84).
   // RED/BLACK: exposed pair near the upper AI+/AI- ferrules
   // (0.068 and 0.162, 2.206, 0.665). They are both disconnected here.
   // Project both through the same factory camera each frame; no arbitrary
   // screen offsets, guessed diagonal, or short-circuit to the makunor box.
   const blueWireTip=[0.805,1.071,0.838];
   const sensorRedBlackTip=[0.115,2.206,0.665];
   const a=projectFactoryPoint(blueWireTip,cam,W,H);
   const b=projectFactoryPoint(sensorRedBlackTip,cam,W,H);
   const matchInView=a&&b&&a.x>0&&a.x<W&&b.x>0&&b.x<W;
   mismatchVisual.style.opacity=(matchInView?mismatchAlpha:0).toFixed(3);
   mismatchCaption.style.opacity=(matchInView?mismatchAlpha:0).toFixed(3);
   if(matchInView){
     mismatchVisual.setAttribute('viewBox',`0 0 ${W} ${H}`);
     const dx=b.x-a.x,dy=b.y-a.y;
     // The path starts AT the blue cable connector and ends AT the free
     // red/black conductor pair. Control points follow the user's steep,
     // nearly vertical black reference stroke instead of a shallow arc.
     const ax=a.x,ay=a.y;
     const bx=b.x,by=b.y;
     const c1x=ax+dx*.12,c1y=ay+dy*.32;
     const c2x=bx-dx*.10,c2y=by-dy*.37;
     mismatchPath.setAttribute('d',`M ${ax.toFixed(1)} ${ay.toFixed(1)} C ${c1x.toFixed(1)} ${c1y.toFixed(1)}, ${c2x.toFixed(1)} ${c2y.toFixed(1)}, ${bx.toFixed(1)} ${by.toFixed(1)}`);
     mismatchPinA.setAttribute('cx',ax.toFixed(1)); mismatchPinA.setAttribute('cy',ay.toFixed(1));
     mismatchPinB.setAttribute('cx',bx.toFixed(1)); mismatchPinB.setAttribute('cy',by.toFixed(1));
     // Center the small label above the entire sensor ↔ controller gap.
     const centerX=(ax+bx)*.5, upperY=Math.min(ay,by);
     mismatchCaption.style.left=clamp(centerX,64,W-64).toFixed(1)+'px';
     mismatchCaption.style.top=clamp(upperY-17,W<=760?105:145,H-125).toFixed(1)+'px';
   }
   const monitorAlpha=signalSmooth(3.45,3.73,p)*(1-signalSmooth(4.53,4.86,p));
   const canShow=monitorAlpha>.012;
   waveMonitor.classList.toggle('active',canShow);
   waveMonitor.style.opacity=monitorAlpha.toFixed(3);
   if(!canShow)return;
   // Project a real rectangular plane located just above and slightly to the
   // right of the makunor face, aligned with the product perspective while
   // clearing nearby wires and terminal runs.
   const centerX=.86, centerY=2.87, planeZ=.93;
   const planeW=1.08,planeH=.54;
   const worldCorners=[
      [centerX-planeW*.5,centerY+planeH*.5,planeZ],
      [centerX+planeW*.5,centerY+planeH*.5,planeZ],
      [centerX+planeW*.5,centerY-planeH*.5,planeZ],
      [centerX-planeW*.5,centerY-planeH*.5,planeZ]
   ];
   const pts=worldCorners.map(pt=>projectFactoryPoint(pt,cam,W,H));
   const visibleQuad=pts.every(pt=>pt&&Number.isFinite(pt.x)&&Number.isFinite(pt.y))&&pts.some(pt=>pt.x>0&&pt.x<W&&pt.y>0&&pt.y<H);
   waveMonitor.style.visibility=visibleQuad?'visible':'hidden';
   if(visibleQuad){
     // Homography from a 210×142 DOM rectangle to the projected 3D plane.
     // This preserves vanishing perspective; no fixed rotateY or fake tilt.
     const transform=cssProjectiveQuad(pts,210,142);
     waveMonitor.style.transform=transform;
   }
   // One source of truth: the same state.voltage used by the existing slider.
   const mappedOutput=state.voltage*3;
   const fail=mappedOutput>3.3+1e-8;
   waveMonitor.style.setProperty('--wave-color',fail?'#ed6158':'#6ed4b0');
   waveStatus.textContent=t(fail?'OFFLINE CHECK FAIL':'OFFLINE CHECK PASS');
   waveSubstatus.textContent=fail?t('BENCH REVIEW READY'):'';
   const ctx=waveCtx, w=waveCanvas.width,h=waveCanvas.height;
   ctx.clearRect(0,0,w,h);
   ctx.fillStyle='#292624';ctx.fillRect(0,0,w,h);
   // horizontal industrial scope grid; drawn at full canvas resolution.
   ctx.strokeStyle='rgba(145,173,189,.13)';ctx.lineWidth=2;
   for(let i=1;i<8;i++){const y=(h/8)*i;ctx.beginPath();ctx.moveTo(25,y);ctx.lineTo(w-25,y);ctx.stroke();}
   ctx.strokeStyle=fail?'#e4554e':'#6dd3b0';ctx.lineWidth=12;ctx.lineCap='round';ctx.lineJoin='round';
   ctx.shadowColor=fail?'rgba(225,76,70,.45)':'rgba(94,203,164,.35)';ctx.shadowBlur=17;
   const phase=state.reduced?0:time*.0027;
   ctx.beginPath();
   for(let x=18;x<=w-18;x+=4){
     const t=(x-18)/(w-36);
     const y=h*.51-Math.sin(t*Math.PI*3.1-phase)*h*.25-Math.sin(t*Math.PI*.75+phase*.37)*h*.055;
     if(x===18)ctx.moveTo(x,y);else ctx.lineTo(x,y);
   }
   ctx.stroke();ctx.shadowBlur=0;
 }
 function drawSignalFrame(t){
   if(state.inView && state.chapter===4){state.voltage=state.reduced?.55:.86+.74*Math.sin(t*.00085);renderSim();}
   if(state.inView && (state.progress<6 || !state.signalCleared)){updateSignalVisuals(t);state.signalCleared=state.progress>=6;}
   if(waveRunning)requestAnimationFrame(drawSignalFrame);
 }
 requestAnimationFrame(drawSignalFrame);


 window.morphioCoverOpen=progress=>smooth(7.48,8.18,progress)*(1-smooth(8.58,9.29,progress));
 let lastChapter=-1;
 const SIM_MAX=1.65;
 function renderSim(){
  const l=$('voltageLabel');if(!l)return;const v=state.voltage,out=v*3,fail=out>3.3+1e-8,pct=(v/SIM_MAX*100).toFixed(2)+'%';
  l.textContent=formatVoltage(v);$('legacyValue').textContent=formatVoltage(out);$('legacyValue').classList.toggle('fail',fail);
  $('simFill').style.width=pct;$('simThumb').style.left=pct;$('simFill').classList.toggle('fail',fail);
  const st=$('simState');st.textContent=t(fail?'Above the controller’s 3.3 V limit':'Within the controller’s 3.3 V limit');st.classList.toggle('fail',fail);
 }
 function updateChapter(index){
  const ch=chapters[index];
  stageNumber.textContent='';
  stageKicker.textContent=ch.kicker?t(ch.kicker):'';stageTitle.textContent=t(ch.title);stageDescription.textContent=t(ch.desc);stageFoot.innerHTML=`<span class="tiny-red-dot"></span>${t(ch.foot)}`;
  let showFeatures=index===4||(index>=7&&index<=10);
  featureControls.hidden=!showFeatures;featureDetail.hidden=!showFeatures;
  if(showFeatures){
   if(index===4){
    featureControls.innerHTML=`<div class="sim-widget sim-auto" aria-hidden="true"><div class="sim-row"><span>${t('EXAMPLE INPUT SIGNAL')}</span><strong id="voltageLabel"></strong></div><div class="sim-track"><span class="sim-fill" id="simFill"></span><span class="sim-limit"><span>${t('3.3 V limit')}</span></span><span class="sim-thumb" id="simThumb"></span></div><div class="sim-output"><span>${t('Adapted output')}</span><strong id="legacyValue"></strong></div><p class="sim-state" id="simState"></p></div>`;
    featureDetail.hidden=true;featureDetail.textContent='';renderSim();
   }else{
    const family=index>=9?'ai':'hardware';if(state.family!==family){state.family=family;state.selected=family==='ai'?'docs':'io'}
    featureControls.replaceChildren();
    for(const [id,title] of features[family]){
     const b=document.createElement('button');b.textContent=t(title);b.dataset.option=id;b.classList.toggle('active',state.selected===id);b.setAttribute('aria-pressed',String(state.selected===id));b.addEventListener('click',()=>{state.selected=id;updateChapter(index)});featureControls.appendChild(b);
    }
    featureDetail.textContent=t(features[family].find(f=>f[0]===state.selected)[2]);
   }
  }
  if(lastChapter!==index)stageCopy.scrollTop=0;
  lastChapter=index;
 }
 function updateScroll(){
  const r=story.getBoundingClientRect();
  state.inView=r.top<innerHeight+150 && r.bottom>-150;
  const scrollUnits=clamp(-r.top*12/Math.max(1,r.height-story.firstElementChild.offsetHeight),0,12);
  const p=clamp(scrollUnits-1,0,11);
  state.progress=p;
  if(!state.inView && state.oldProgress===p)return;
  state.oldProgress=p;
  const chapter=Math.max(0,Math.min(11,Math.round(p)));
  if(chapter!==lastChapter){state.chapter=chapter;updateChapter(chapter)}
  const reveal=state.reduced?Number(scrollUnits>=.45):smooth(.02,.78,scrollUnits);
  hero.style.opacity=(1-reveal).toFixed(3);
  hero.style.visibility=reveal>=1?'hidden':'visible';
  hero.setAttribute('aria-hidden',reveal>=1?'true':'false');
  hero.querySelector('.lead-inner').style.transform=state.reduced?'none':`translateY(${-22*reveal}px)`;
  // Scroll-driven text handoffs: fade out before each chapter boundary and
  // fade in after it, with a readable plateau. No timers or camera changes.
  const delta=p-chapter;
  const enter=chapter===0?1:smooth(-.50,-.32,delta);
  const leave=chapter===11?1:1-smooth(.32,.50,delta);
  const copyAlpha=state.reduced?reveal:enter*leave*smooth(.48,.96,scrollUnits);
  const copyShift=state.reduced?0:10*((1-enter)-(1-leave));
  stageCopy.dataset.chapter=String(chapter);
  stageCopy.style.opacity=copyAlpha.toFixed(3);
  stageCopy.style.setProperty('--copy-shift',`${copyShift.toFixed(2)}px`);
  const interactive=copyAlpha>.2&&reveal>=.98;
  stageCopy.style.pointerEvents=interactive?'auto':'none';
  featureControls.inert=!interactive;
  // Do not expose controls/text hidden under the opening headline or during handoffs.
  stageCopy.setAttribute('aria-hidden',reveal<.04||copyAlpha<.01?'true':'false');
  progressFill.style.width=(p/11*100).toFixed(2)+'%';
  scrollCue.style.opacity=String(1-smooth(.5,1.4,p));
  aiNodes.classList.toggle('visible',p>=8.85);
  aiNodes.style.opacity=String(smooth(8.72,9.3,p));
  aiNodes.style.transform=`translateY(${Math.round((1-smooth(8.72,9.3,p))*25)}px)`;
  modelState.textContent=t(p>=9?'ENGINEERING INTELLIGENCE · CONCEPT':p>=6.4?'MAKUNOR DEVICE · 3D MODEL':'INDUSTRIAL FACTORY · 3D MODEL');
  sceneCaption.style.opacity=String(1-smooth(6,7,p)*.5);
  updateFactoryCallouts();
  if(state.inView && !state.threeReady && fallback3DState?.flat)fallback3DState.draw();
 }
 window.addEventListener('morphio-language-change',()=>{$('demoStatus').textContent='';updateChapter(lastChapter<0?0:lastChapter);updateScroll();});
 window.morphioUpdateScroll=updateScroll;
 addEventListener('scroll',updateScroll,{passive:true});addEventListener('resize',updateScroll,{passive:true});
 let dragging=false,startX=0,startY=0;
 const viewStage=$('viewStage');
 viewStage.addEventListener('pointerdown',e=>{if(state.progress<6.65||e.target.closest('button'))return;dragging=true;startX=e.clientX;startY=e.clientY;viewStage.setPointerCapture(e.pointerId)});
 viewStage.addEventListener('pointermove',e=>{if(!dragging)return;state.yaw=clamp(state.yaw+(e.clientX-startX)*.004,-.35,.35);state.pitch=clamp(state.pitch+(startY-e.clientY)*.002,-.23,.23);startX=e.clientX;startY=e.clientY;if(fallback3DState)fallback3DState.draw()});
 viewStage.addEventListener('pointerup',()=>dragging=false);viewStage.addEventListener('pointercancel',()=>dragging=false);
 // Official public accounts aren't configured yet. Replace blank values with official URLs.
 const SOCIAL_LINKS={linkedin:'', instagram:'https://www.instagram.com/makunor.tech/', email:''};
 // Buttons and demo interaction: never suggest a booking was sent without backend.
 const dialog=$('demoDialog'),openDemo=$('openDemo'),demoForm=$('demoForm');
 const showDialog=e=>{if(e)e.preventDefault();dialog.showModal()};
 openDemo.addEventListener('click',showDialog);
 document.querySelectorAll('a[href="#contact"]').forEach(a=>a.addEventListener('click',showDialog));

 demoForm.addEventListener('submit',async e=>{e.preventDefault();const d=new FormData(demoForm);const text=`${t('makunor introduction request')}\n\n${t('Name')}: ${d.get('name')}\n${t('Email')}: ${d.get('email')}\n${t('Replacement challenge')}: ${d.get('usecase')||t('Not specified')}`;
  try{await navigator.clipboard.writeText(text);$('demoStatus').textContent=t('Draft copied. Paste it into an Instagram message to send it.')}
  catch{$('demoStatus').textContent=t('Request is ready, but clipboard access is unavailable. Copy the form details manually; no message has been sent.')}
 });

 document.querySelectorAll('[data-social]').forEach(a=>{
   const network=a.dataset.social,url=String(SOCIAL_LINKS[network]||'').trim();
   const valid=network==='email'?/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(url):/^https:\/\//i.test(url);
   if(valid){
     a.href=network==='email'?'mailto:'+url+'?subject='+encodeURIComponent('makunor inquiry'):url;
     if(network!=='email'){a.target='_blank';a.rel='noopener noreferrer';}
   }else{
     a.hidden=true;
   }
 });
 const footer=document.querySelector('.footer');if('IntersectionObserver' in window){new IntersectionObserver(es=>{header.classList.toggle('hide-header',es[0].isIntersecting)}, {threshold:.05}).observe(footer)}

 // ---------------------------------------------------------------
 // Offline WebGL fallback loads geometry exported from the SAME GLBs.
 // This is still true 3D depth-tested mesh geometry (not a 2D canvas illustration).
 // ---------------------------------------------------------------
 // V66: the 3.9 MB backup geometry is downloaded only when the main renderer
 // fails or has not started after a few seconds.
 let fallback3DState=null,fallbackRequested=false;
 function startFallback(){
 if(fallback3DState||state.threeReady)return;
 const fallbackBuffers=window.MORPHIO_TRIANGLE_BUFFERS||null;
 const gl=fallbackCanvas.getContext('webgl',{alpha:false,antialias:true,powerPreference:'high-performance'});
 if(gl&&fallbackBuffers){
  function compile(type,src){const sh=gl.createShader(type);gl.shaderSource(sh,src);gl.compileShader(sh);if(!gl.getShaderParameter(sh,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(sh));return sh}
  try{
   const vs=compile(gl.VERTEX_SHADER,`attribute vec3 aPos; attribute vec3 aN; attribute vec3 aColor;uniform mat4 uVP;uniform mat4 uM;varying vec3 vColor;varying vec3 vN;varying float vDepth;void main(){vec4 wp=uM*vec4(aPos,1.0);vec4 cp=uVP*wp;gl_Position=cp;vN=mat3(uM)*aN;vColor=aColor;vDepth=cp.w;}`);
   const fs=compile(gl.FRAGMENT_SHADER,`precision mediump float;varying vec3 vColor;varying vec3 vN;varying float vDepth;uniform float uAlpha;void main(){vec3 n=normalize(vN);float diff=max(dot(n,normalize(vec3(0.48,0.88,0.96))),0.);vec3 col=vColor*(0.52+0.67*diff);col+=vec3(.058,.074,.08)*pow(diff,4.);float fog=smoothstep(6.0,17.5,vDepth);col=mix(col,vec3(.0,.0,.0),fog*.62);gl_FragColor=vec4(col,uAlpha);}`);
   const prog=gl.createProgram();gl.attachShader(prog,vs);gl.attachShader(prog,fs);gl.linkProgram(prog);if(!gl.getProgramParameter(prog,gl.LINK_STATUS))throw new Error('WebGL link failed');gl.useProgram(prog);
   const posLoc=gl.getAttribLocation(prog,'aPos'),nLoc=gl.getAttribLocation(prog,'aN'),colLoc=gl.getAttribLocation(prog,'aColor'),vpLoc=gl.getUniformLocation(prog,'uVP'),modelLoc=gl.getUniformLocation(prog,'uM'),alphaLoc=gl.getUniformLocation(prog,'uAlpha');
   const identity=()=>new Float32Array([1,0,0,0,0,1,0,0,0,0,1,0,0,0,0,1]);
   const translated=(x,y,z)=>{const m=identity();m[12]=x;m[13]=y;m[14]=z;return m};
   const decoded={};
   for(const [key,value] of Object.entries(fallbackBuffers)){
     const raw=atob(value),buf=new ArrayBuffer(raw.length),u8=new Uint8Array(buf);for(let i=0;i<raw.length;i++)u8[i]=raw.charCodeAt(i);
     const data=new Float32Array(buf),vbo=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,vbo);gl.bufferData(gl.ARRAY_BUFFER,data,gl.STATIC_DRAW);decoded[key]={vbo,count:data.length/9};
   }
   gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.enable(gl.BLEND);gl.blendFunc(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA);
   function norm(a){const d=Math.hypot(...a)||1;return a.map(x=>x/d)}
   function cross(a,b){return[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]]}
   function dot(a,b){return a.reduce((s,v,i)=>s+v*b[i],0)}
   function viewMatrix(eye,at){const z=norm(eye.map((v,i)=>v-at[i])),x=norm(cross([0,1,0],z)),y=cross(z,x);return new Float32Array([x[0],y[0],z[0],0,x[1],y[1],z[1],0,x[2],y[2],z[2],0,-dot(x,eye),-dot(y,eye),-dot(z,eye),1])}
   function persp(fov,aspect,near,far){const f=1/Math.tan(fov*Math.PI/360);return new Float32Array([f/aspect,0,0,0,0,f,0,0,0,0,(far+near)/(near-far),-1,0,0,2*far*near/(near-far),0])}
   function mul(A,B){const C=new Float32Array(16);for(let c=0;c<4;c++)for(let r=0;r<4;r++)C[4*c+r]=A[r]*B[4*c]+A[4+r]*B[4*c+1]+A[8+r]*B[4*c+2]+A[12+r]*B[4*c+3];return C}
   function drawMesh(name,mat,opacity=1){if(opacity<.01)return;const mesh=decoded[name];gl.bindBuffer(gl.ARRAY_BUFFER,mesh.vbo);gl.enableVertexAttribArray(posLoc);gl.enableVertexAttribArray(nLoc);gl.enableVertexAttribArray(colLoc);gl.vertexAttribPointer(posLoc,3,gl.FLOAT,false,36,0);gl.vertexAttribPointer(nLoc,3,gl.FLOAT,false,36,12);gl.vertexAttribPointer(colLoc,3,gl.FLOAT,false,36,24);gl.uniformMatrix4fv(modelLoc,false,mat);gl.uniform1f(alphaLoc,opacity);gl.drawArrays(gl.TRIANGLES,0,mesh.count)}
   let lastWidth=0,lastHeight=0;
   function draw(){if(state.threeReady||!state.inView)return;
    const w=innerWidth,h=innerHeight, dpr=Math.min(devicePixelRatio||1,w<760?1.35:1.5);
    const pw=Math.min(3840,Math.round(w*dpr)),ph=Math.min(2160,Math.round(h*dpr));
    if(pw!==lastWidth||ph!==lastHeight){fallbackCanvas.width=pw;fallbackCanvas.height=ph;lastWidth=pw;lastHeight=ph;gl.viewport(0,0,pw,ph)}
    gl.clearColor(0,0,0,1);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    const cam=getCamera(state.progress),proj=persp(cam.fov,w/Math.max(h,1),.05,100);
    proj[9]-=2*cam.lift;
    const VP=mul(proj,viewMatrix(cam.eye,cam.target));
    gl.uniformMatrix4fv(vpLoc,false,VP);
    const factoryAlpha=1-smooth(5.90,6.95,state.progress);
    if(factoryAlpha>.02){drawMesh('factory_floor',identity(),factoryAlpha);drawMesh('factory',identity(),factoryAlpha);}
    const bodyPosition=[.35,1.62,.45], lidOffset=window.morphioCoverOpen(state.progress);
    const deviceAlpha=smooth(2.28,3.02,state.progress);
    drawMesh('body',translated(...bodyPosition),deviceAlpha);
    drawMesh('internals',translated(...bodyPosition),deviceAlpha*smooth(.15,.70,lidOffset));
    drawMesh('cover',translated(bodyPosition[0]+lidOffset*.76,bodyPosition[1],bodyPosition[2]+lidOffset*.14),deviceAlpha);
    // Correct user-supplied logo: fallback projects its real position on the lid.
    const local=[.35+lidOffset*.76,1.62+.23,.45+.335+lidOffset*.14];
    const clip=[VP[0]*local[0]+VP[4]*local[1]+VP[8]*local[2]+VP[12],VP[1]*local[0]+VP[5]*local[1]+VP[9]*local[2]+VP[13],VP[3]*local[0]+VP[7]*local[1]+VP[11]*local[2]+VP[15]];
    const visible=clip[2]>.001&&Math.abs(clip[0]/clip[2])<1.3&&Math.abs(clip[1]/clip[2])<1.3&&state.progress>2.42;
    if(visible){const x=(clip[0]/clip[2]*.5+.5)*w,y=(-clip[1]/clip[2]*.5+.5)*h;const pixelWidth=Math.min(220,Math.max(12,.17*h/(2*clip[2]*Math.tan(cam.fov*Math.PI/360))));fallbackLogo.style.left=x+'px';fallbackLogo.style.top=y+'px';fallbackLogo.style.width=pixelWidth+'px';fallbackLogo.style.opacity=String(clamp(smooth(2.5,3.05,state.progress)))}else fallbackLogo.style.opacity='0';
   }
   fallback3DState={draw};
   let previousFrame;
   function loop(){if(!state.threeReady){
     if(state.inView){
       const key=[state.progress,state.pitch,state.yaw,innerWidth,innerHeight,devicePixelRatio].join('/');
       if(key!==previousFrame){draw();previousFrame=key}
     }else previousFrame=null;
     requestAnimationFrame(loop)
   }}
   requestAnimationFrame(loop);
  }catch(err){console.warn('Offline WebGL fallback unavailable',err);modelState.textContent='WEBGL NOT AVAILABLE'}
 }else{
   if(fallbackBuffers){
     // Software-rendered camera into Canvas 2D for sandboxed browsers without WebGL.
     // These are still triangles from the exact GLB meshes, not swapped drawings.
     const ctx=fallbackCanvas.getContext('2d',{alpha:false});
     if(ctx){
       const geometries={};
       for(const [key,value] of Object.entries(fallbackBuffers)){
         const raw=atob(value),buffer=new ArrayBuffer(raw.length),u8=new Uint8Array(buffer);
         for(let i=0;i<raw.length;i++)u8[i]=raw.charCodeAt(i);
         geometries[key]=new Float32Array(buffer);
       }
       const norm=(a)=>{const l=Math.hypot(...a)||1;return a.map(v=>v/l)};
       const cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
       const dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
       const srcColor=[0,0,0],light=norm([.50,.86,1.0]);
       let lastW=0,lastH=0,painting=false,frameReq=0;
       function paint(){
         painting=false;if(state.threeReady)return;
         const W=innerWidth,H=innerHeight,ratio=Math.min(1.35,devicePixelRatio||1);
         const ww=Math.round(W*ratio),hh=Math.round(H*ratio);
         if(ww!==lastW||hh!==lastH){fallbackCanvas.width=ww;fallbackCanvas.height=hh;lastW=ww;lastH=hh}
         ctx.setTransform(ratio,0,0,ratio,0,0);ctx.fillStyle='#000000';ctx.fillRect(0,0,W,H);
         const cam=getCamera(state.progress);
         const front=norm(cam.target.map((t,i)=>t-cam.eye[i])),right=norm(cross(front,[0,1,0])),up=cross(right,front);
         const fx=H/(2*Math.tan(cam.fov*Math.PI/360)),faces=[];
         const deviceAlpha=smooth(2.28,3.02,state.progress),factoryAlpha=1-smooth(5.90,6.95,state.progress);
         const coverOpen=window.morphioCoverOpen(state.progress);
         const batches=[['factory_floor',0,0,0,factoryAlpha,0],['factory',0,0,0,factoryAlpha,1],['body',.35,1.62,.45,deviceAlpha,2],['internals',.35,1.62,.45,deviceAlpha*smooth(.18,.65,coverOpen),2],['cover',.35+coverOpen*.76,1.62,.45+coverOpen*.14,deviceAlpha,3]];
         for(const [name,tx,ty,tz,alpha,priority] of batches){
           if(alpha<.02)continue;const arr=geometries[name];
           for(let j=0;j<arr.length;j+=27){
             const mx=tx+(arr[j]+arr[j+9]+arr[j+18])/3,my=ty+(arr[j+1]+arr[j+10]+arr[j+19])/3,mz=tz+(arr[j+2]+arr[j+11]+arr[j+20])/3;
             const nx=arr[j+3],ny=arr[j+4],nz=arr[j+5];
             if((cam.eye[0]-mx)*nx+(cam.eye[1]-my)*ny+(cam.eye[2]-mz)*nz<0)continue;
             const points=[];let avg=0,bad=false;
             for(let k=0;k<3;k++){
               const b=j+k*9,dx=arr[b]+tx-cam.eye[0],dy=arr[b+1]+ty-cam.eye[1],dz=arr[b+2]+tz-cam.eye[2];
               const dep=dx*front[0]+dy*front[1]+dz*front[2];
               if(dep<.12){bad=true;break}
               avg+=dep;
               points.push([W/2+(dx*right[0]+dy*right[1]+dz*right[2])*fx/dep,H*(.5-cam.lift)-(dx*up[0]+dy*up[1]+dz*up[2])*fx/dep]);
             }
             if(bad)continue;avg/=3;
             const lambert=Math.max(0,nx*light[0]+ny*light[1]+nz*light[2]);
             const diffuse=.58+.62*lambert;const fog=clamp((avg-7)/16)*.60;
             const r=Math.round(mix(arr[j+6]*255*diffuse,0,fog)),g=Math.round(mix(arr[j+7]*255*diffuse,0,fog)),b=Math.round(mix(arr[j+8]*255*diffuse,0,fog));
             const col=`rgba(${clamp(r,0,255)},${clamp(g,0,255)},${clamp(b,0,255)},${alpha.toFixed(3)})`;
             faces.push([avg,points,col,priority]);
           }
         }
         faces.sort((a,b)=>a[3]-b[3]||b[0]-a[0]);ctx.lineWidth=.4;ctx.lineJoin='round';
         for(const f of faces){const P=f[1];ctx.beginPath();ctx.moveTo(P[0][0],P[0][1]);ctx.lineTo(P[1][0],P[1][1]);ctx.lineTo(P[2][0],P[2][1]);ctx.closePath();ctx.fillStyle=f[2];ctx.fill();}
         const logoWorld=[.35+coverOpen*.76,1.62+.23,.45+.337+coverOpen*.14];
         const dx=logoWorld[0]-cam.eye[0],dy=logoWorld[1]-cam.eye[1],dz=logoWorld[2]-cam.eye[2],dep=dx*front[0]+dy*front[1]+dz*front[2];
         if(dep>.1&&state.progress>2.45){
           const x=W/2+(dx*right[0]+dy*right[1]+dz*right[2])*fx/dep,y=H*(.5-cam.lift)-(dx*up[0]+dy*up[1]+dz*up[2])*fx/dep;
           const pix=Math.max(12,Math.min(240,.17*fx/dep));
           fallbackLogo.style.left=x+'px';fallbackLogo.style.top=y+'px';fallbackLogo.style.width=pix+'px';fallbackLogo.style.opacity=String(deviceAlpha);
         }else fallbackLogo.style.opacity='0';
       }
       function draw(){if(frameReq)cancelAnimationFrame(frameReq);frameReq=requestAnimationFrame(()=>{frameReq=0;paint()})}
       fallback3DState={draw,flat:true};
       requestAnimationFrame(paint);
     }else modelState.textContent='WEBGL UNAVAILABLE';
   }else modelState.textContent='3D MODEL INITIALIZING';
 }
 }
 window.morphioNeedFallback=()=>{
  if(fallbackRequested||state.threeReady)return;fallbackRequested=true;
  if(window.MORPHIO_TRIANGLE_BUFFERS){startFallback();return}
  const sc=document.createElement('script');sc.src='assets/fallback_buffers.js';sc.async=true;
  sc.onload=startFallback;sc.onerror=()=>{modelState.textContent='3D MODEL UNAVAILABLE'};document.head.appendChild(sc);
 };
 if(!('WebGLRenderingContext' in window))window.morphioNeedFallback();
 setTimeout(()=>{if(!state.threeReady)window.morphioNeedFallback()},6000);
 // Called by Three.js module when a real PBR rendering is ready, without a blank frame.
 window.morphioActivateThree=()=>{state.threeReady=true;$('threeMount').classList.add('ready');fallbackLogo.style.display='none';setTimeout(()=>{fallbackCanvas.style.visibility='hidden'},700)};
 // V64: the footer wordmark spans the full content width at any screen size.
 const giant=document.querySelector('.footer-giant'),giantRef=document.querySelector('.footer-bottom');
 function fitGiant(){
   if(!giant||!giantRef)return;
   giant.style.fontSize='100px';
   const r=document.createRange();r.selectNodeContents(giant);
   const textW=r.getBoundingClientRect().width,avail=giantRef.getBoundingClientRect().width;
   if(textW>0&&avail>0)giant.style.fontSize=(100*avail/textW).toFixed(2)+'px';
 }
 fitGiant();addEventListener('resize',fitGiant,{passive:true});
 if(document.fonts&&document.fonts.ready)document.fonts.ready.then(fitGiant);
 updateScroll();
})();

