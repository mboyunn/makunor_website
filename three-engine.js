
/* makunor production-path WebGL renderer.
   Uses THREE.WebGLRenderer, PBR lights/materials and GLTFLoader to display
   actual authored .glb assets. ONE scene, ONE hardware instance and ONE camera.
   Source files must be served over HTTP (python3 -m http.server 8080).
   The standalone HTML includes the GLB bytes inline and can load as a file.
 */
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';

async function bootstrapThree(){
try{
const $=id=>document.getElementById(id);
const state=window.morphioSceneState;
const smooth=window.morphioSmooth;
const root=$('threeMount');
if(!root||!state)throw new Error('makunor stage not initialized');
const assetBytes=window.MORPHIO_GLB_DATA||null;
const logoURL=(document.getElementById('fallbackLogo')?.src)||new URL('./assets/morphio_mark_4k.png',import.meta.url).href;
const loader=new GLTFLoader();
const decodeBase64=(data)=>{
 const binary=atob(data),bytes=new Uint8Array(binary.length);
 for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 return bytes.buffer;
};
async function loadModel(name){
 let buffer;
 if(assetBytes&&assetBytes[name])buffer=decodeBase64(assetBytes[name]);
 else{
  const response=await fetch(new URL(`./assets/${name}.glb`,import.meta.url));
  if(!response.ok)throw new Error(`Model missing: ${name}`);
  buffer=await response.arrayBuffer();
 }
 const gltf=await loader.parseAsync(buffer,'');
 return gltf.scene;
}

const scene=new THREE.Scene();
scene.background=new THREE.Color(0x000000);
scene.fog=new THREE.FogExp2(0x000000,.016);
const camera=new THREE.PerspectiveCamera(39,window.innerWidth/window.innerHeight,.045,70);
const renderer=new THREE.WebGLRenderer({alpha:false,antialias:true,powerPreference:'high-performance'});
renderer.setClearColor(0x000000,1);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.08;
const compact=matchMedia('(max-width: 760px)').matches;
renderer.shadowMap.enabled=true;
renderer.shadowMap.autoUpdate=false;
let shadowPose='';
renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,window.innerWidth>=1920?1.35:window.innerWidth<680?1.35:1.5));
renderer.setSize(root.clientWidth||innerWidth,root.clientHeight||innerHeight,false);
renderer.domElement.setAttribute('aria-label','Interactive 3D industrial factory with makunor hardware');
root.appendChild(renderer.domElement);

const hemi=new THREE.HemisphereLight(0xeeeae5,0x33312f,1.55);scene.add(hemi);
const mainLight=new THREE.DirectionalLight(0xfff4e8,2.95);mainLight.position.set(-3.5,8,5.5);mainLight.castShadow=true;
const shadowSize=compact?512:1024;mainLight.shadow.mapSize.set(shadowSize,shadowSize);mainLight.shadow.camera.left=-9;mainLight.shadow.camera.right=9;mainLight.shadow.camera.top=8;mainLight.shadow.camera.bottom=-8;mainLight.shadow.camera.near=.5;mainLight.shadow.camera.far=22;mainLight.shadow.bias=-.00018;scene.add(mainLight);
const sideLight=new THREE.DirectionalLight(0xd2cdc6,.95);sideLight.position.set(6,4,-3);scene.add(sideLight);
const warmLight=new THREE.PointLight(0xffd6ac,24,10,2.2);warmLight.position.set(-3.3,3.7,2.2);scene.add(warmLight);
const ledGlow=new THREE.PointLight(0xe1b494,8,4,2.6);ledGlow.position.set(2.25,2.60,.8);scene.add(ledGlow);

function generateConcreteTexture(){
 const c=document.createElement('canvas');c.width=c.height=512;
 const cx=c.getContext('2d'),id=cx.createImageData(512,512);
 for(let y=0;y<512;y++)for(let x=0;x<512;x++){
   const seed=(Math.sin(x*19.93+y*37.11)*43758.5453)%1;
   const brightness=85+seed*16 + 9*Math.sin(y*.019)*Math.cos(x*.023);
   const i=(y*512+x)*4;
   id.data[i]=brightness*.86;id.data[i+1]=brightness*.92;id.data[i+2]=brightness*.96;id.data[i+3]=255;
 }
 cx.putImageData(id,0,0);cx.strokeStyle='rgba(30,37,41,.28)';cx.lineWidth=1;
 for(let k=0;k<8;k++){let x=(k*71)%512;cx.beginPath();cx.moveTo(x,0);cx.lineTo(x-40+(k%3)*15,512);cx.stroke()}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3.5,2.4);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=Math.min(8,renderer.capabilities.getMaxAnisotropy());return t;
}
const texturedFloor=new THREE.Mesh(new THREE.PlaneGeometry(10.2,7.1),new THREE.MeshStandardMaterial({map:generateConcreteTexture(),roughness:.95,metalness:.07,transparent:true,opacity:.22}));
texturedFloor.rotation.x=-Math.PI/2;texturedFloor.position.set(0,.004,-.65);texturedFloor.receiveShadow=true;scene.add(texturedFloor);

function toCanvasTexture(label,opts={}){
 const c=document.createElement('canvas');c.width=1024;c.height=256;const x=c.getContext('2d');x.clearRect(0,0,1024,256);
 x.fillStyle=opts.bg||'rgba(0,0,0,0)';if(opts.bg)x.fillRect(0,0,1024,256);
 x.fillStyle=opts.color||'#dce5e8';x.textAlign='center';x.textBaseline='middle';x.font=`${opts.weight||750} ${opts.size||104}px ui-monospace,Consolas,monospace`;x.fillText(label,512,130,936);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;t.anisotropy=8;return t;
}
function labelOnDevice(group,text,w,h,x,y,z,opts={}){
 const material=new THREE.MeshBasicMaterial({map:toCanvasTexture(text,opts),transparent:true,depthWrite:false,side:THREE.DoubleSide,toneMapped:false});
 const mesh=new THREE.Mesh(new THREE.PlaneGeometry(w,h),material);mesh.position.set(x,y,z);mesh.renderOrder=15;group.add(mesh);return mesh;
}
function coloredLED(group,x,y,z,color){
 const shape=new THREE.SphereGeometry(.016,16,12);
 const sphere=new THREE.Mesh(shape,new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:1.35,roughness:.28,metalness:0}));sphere.position.set(x,y,z);group.add(sphere);
}

async function loadAll(){
 const [factory,body,cover]=await Promise.all([loadModel('factory'),loadModel('morphio_body'),loadModel('morphio_cover')]);
 return {factory,body,cover};
}
try{
 const {factory,body,cover}=await loadAll();
 factory.name='FACTORY_ASSET';scene.add(factory);
 factory.traverse(o=>{
  if(!o.isMesh)return;
  o.receiveShadow=/floor|cabinet|plate|pipe|rail|stand/.test(o.name.toLowerCase());
  o.castShadow=/tank|cabinet|pipe_|motor_|stand_|beam|module/.test(o.name.toLowerCase());
 });
 const bodyGroup=new THREE.Group();bodyGroup.name='MORPHIO_DEVICE_ASSET';
 bodyGroup.add(body);scene.add(bodyGroup);
 bodyGroup.position.set(.35,1.62,.45);
 body.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 const coverGroup=new THREE.Group();coverGroup.name='MORPHIO_REMOVABLE_LID';coverGroup.add(cover);bodyGroup.add(coverGroup);
 cover.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true}});
 // Correct supplied red M is a physical decal attached to the 3D lid.
 const logoTexture=await new Promise((resolve,reject)=>new THREE.TextureLoader().load(logoURL,resolve,undefined,reject));
 logoTexture.colorSpace=THREE.SRGBColorSpace;logoTexture.anisotropy=8;
 const logoImage=logoTexture.image;
 const aspect=logoImage.naturalHeight/logoImage.naturalWidth;
 logoTexture.generateMipmaps=true;
 logoTexture.minFilter=THREE.LinearMipmapLinearFilter;
 logoTexture.magFilter=THREE.LinearFilter;
 logoTexture.anisotropy=Math.min(16,renderer.capabilities.getMaxAnisotropy());
 const logoMesh=new THREE.Mesh(new THREE.PlaneGeometry(.145,.145*aspect),new THREE.MeshBasicMaterial({map:logoTexture,transparent:true,alphaTest:.08,side:THREE.DoubleSide,depthWrite:false,toneMapped:false}));
 logoMesh.position.set(0,.238,.342);logoMesh.renderOrder=19;coverGroup.add(logoMesh);
 // Keep the hardware cover uncluttered, as in the approved V10 screenshots.
 // The logo remains on the lid; the visible molded faceplates and terminal
 // hardware carry the visual detail. Previously, screen-space text overlays
 // and LED spheres floated in front of the cover and overlapped the logo,
 // status plaque and internal conductors. Those overlays are intentionally
 // removed from the 3D enclosure (the surrounding storytelling remains).
 // The terminal blocks, cable ferrules and physical PCB components are
 // unchanged, with their internal wiring displayed only in service view.
 // Factory screen labels are graphic plates, not fluctuating/overlapping canvas text.
 const plateStyle={size:92,color:'#d6e4e8',bg:'#526774'};
 const plateText=()=>window.morphioI18n.t('Industrial control').toLocaleUpperCase(document.documentElement.lang)+'  /  PLC-01';
 const cabinetLabel=labelOnDevice(factory,plateText(),1.32,.18,2.27,3.22,-.272,plateStyle);
 window.addEventListener('morphio-language-change',()=>{
   const old=cabinetLabel.material.map;
   cabinetLabel.material.map=toCanvasTexture(plateText(),plateStyle);
   old.dispose();
   lastFrame=null;
 });
 const dataScreen=labelOnDevice(factory,'PT-204  /  50 PSI',.32,.075,-2.72,2.36,.851,{size:85,color:'#c5ecf0',bg:'#162b35'});
 // The authored GLB has four PCB conductors that are higher than the lid
 // surface. They must not show in front of the closed cover; only reveal them
 // once the cover has moved aside. Keep these exact same meshes for service
 // mode so we don't switch assets or create a visible pop between models.
 const serviceWiring=[];
 body.traverse(o=>{
   if(o.isMesh && /^internal_.*(?:insulated_wire|PCB_solder_pad)$/.test(o.name)){
     serviceWiring.push(o);
     o.visible=false;
   }
 });
 // Cache original material state. The old fade logic made every GLB material
 // permanently transparent after first appearance, which caused sorting
 // artifacts and let hidden wiring appear on top of the solid cover.
 const materialDefaults=new Map();
 bodyGroup.traverse(o=>{
   if(!o.isMesh||!o.material)return;
   for(const m of (Array.isArray(o.material)?o.material:[o.material])){
     if(!materialDefaults.has(m))materialDefaults.set(m,{transparent:m.transparent,opacity:m.opacity,depthWrite:m.depthWrite});
   }
 });
 const factoryMaterials=new Set();factory.traverse(o=>{if(o.isMesh){const ms=Array.isArray(o.material)?o.material:[o.material];for(const m of ms){m.transparent=true;factoryMaterials.add(m)}}});
 const floorOpacity=texturedFloor.material.opacity;
 // three uses exactly one installed makunor mesh throughout all scroll stages;
 // only its coverGroup is translated when the service view opens.
 const onResize=()=>{camera.aspect=root.clientWidth/Math.max(1,root.clientHeight);camera.updateProjectionMatrix();renderer.setSize(root.clientWidth,root.clientHeight,false);renderer.setPixelRatio(Math.min(devicePixelRatio||1,innerWidth>=1920?1.35:innerWidth<680?1.35:1.5))};
 addEventListener('resize',onResize,{passive:true});onResize();
 let lastMs=0, lastFrame=null, hasRendered=false;
 renderer.domElement.addEventListener('webglcontextrestored',()=>{lastFrame=null});
 function animate(ms){
  requestAnimationFrame(animate);
  if(hasRendered && !state.inView){lastFrame=null;return}
  const key=[state.progress,state.yaw,state.pitch,innerWidth,innerHeight,devicePixelRatio].join('/');
  if(lastFrame===key)return;
  if(ms-lastMs<15)return;lastMs=ms;
  const p=state.progress;
  const c=window.morphioGetCamera(p);
  camera.position.set(...c.eye);camera.lookAt(...c.target);camera.fov=c.fov;camera.updateProjectionMatrix();
  camera.projectionMatrix.elements[9]-=2*c.lift;
  camera.projectionMatrixInverse.copy(camera.projectionMatrix).invert();
  const alpha=1-smooth(5.88,6.98,p);
  factory.visible=alpha>.015;
  if(factory.visible){for(const m of factoryMaterials){m.opacity=alpha;m.depthWrite=alpha>.93}texturedFloor.material.opacity=floorOpacity*alpha}
  texturedFloor.visible=alpha>.01;
  const installedAlpha=smooth(2.3,3.06,p);
  bodyGroup.visible=installedAlpha>.01;
  for(const [material,base] of materialDefaults){
    if(material===logoMesh.material)continue;
    const transitioning=installedAlpha<.995;
    material.transparent=base.transparent||transitioning;
    material.depthWrite=transitioning?false:base.depthWrite;
    material.opacity=base.opacity*installedAlpha;
  }
  const reveal=window.morphioCoverOpen(p);
  coverGroup.position.x=reveal*.76;coverGroup.position.z=reveal*.14;
  coverGroup.rotation.y=-reveal*.13;
  // The wires and pads become visible as their physical cover opens. Keep
  // them out of the closed-lid view, where they were crossing the brand mark.
  for(const wire of serviceWiring)wire.visible=reveal>.48;
  logoMesh.material.opacity=installedAlpha;
  scene.fog.density=.018+smooth(6.3,8.2,p)*.013;
  // Keep one sRGB-authored dark color throughout all scroll stages.
  // setRGB(r,g,b) defaults to linear values; the previous values caused the
  // WebGL renderer to display a visibly brighter gray-blue background.
  scene.background.setHex(0x000000);
  // The light is fixed. Camera movement alone does not change the shadow map.
  const pose=[factory.visible,bodyGroup.visible,reveal].join('/');
  if(!lastFrame || pose!==shadowPose){renderer.shadowMap.needsUpdate=true;shadowPose=pose}
  renderer.render(scene,camera);lastFrame=key;
  if(!hasRendered){hasRendered=true;window.morphioActivateThree();}
 }
 requestAnimationFrame(animate);
}catch(err){
 // A fallback real-mesh WebGL renderer is already running. Never blank the page.
 console.warn('PBR model loader unavailable; offline mesh renderer remains active.',err.message);window.morphioNeedFallback?.();
}

}catch(err){console.warn("Three.js/WebGL unavailable; offline scene remains active.",String(err?.message||err));window.morphioNeedFallback?.();}
}
bootstrapThree();

