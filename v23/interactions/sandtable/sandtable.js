import * as THREE from 'three';
import { GLTFLoader } from '../../vendor/three/GLTFLoader.js?v=21';
const labels=[
 {zh:'君席',en:'Ruler’s Mat',image:'front',textZh:'阼阶（东阶）之上，西向，三层席。堂上为核心礼仪空间，国君之席为主位。',textEn:'On the eastern steps of the main hall, facing west, with three layers of mats. The ruler occupies the principal position in the ceremonial hall.'},
 {zh:'宾席',en:'Guest’s Seat',image:'right',textZh:'宾席在户西，为堂上客位，但无加席。尊者之礼与席位层数相应。',textEn:'The principal guest sits on the western side of the door-and-window area, on the raised hall, but without an additional mat.'},
 {zh:'卿席',en:'Ministers’ Seats',image:'back',textZh:'阼阶之西，面朝西，以北为上，依次向南。席位距国君及堂中之远近，体现尊卑之别。',textEn:'High ministers sit to the west of the eastern steps, facing west, ranked from north to south. Proximity to the ruler and the centre indicates rank.'},
 {zh:'诸侯席',en:'Feudal Lords’ Seats',image:'left',textZh:'堂上以南向为尊，室内以东向为尊。最尊处通常南向，居堂的礼仪中心。',textEn:'On the raised hall, south-facing is honoured; in the inner chamber, east-facing is honoured. The most honoured seat occupies the ceremonial centre.'}
];
const canvas=document.querySelector('#scene'),viewer=document.querySelector('.viewer'),tabs=[...document.querySelectorAll('[data-side]')];
const label=(s)=>labels[s];
let current=-1,ready=false,angle=0,targetAngle=0,pitch=.34,targetPitch=.34,zoom=1,targetZoom=1,dragging=false,downX=0,downY=0,lastX=0,lastY=0,moved=false,reduceMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;
const TAU=Math.PI*2,STEP=Math.PI/2,normalize=(v)=>((v%TAU)+TAU)%TAU,sector=(v)=>Math.round(normalize(v)/STEP)%4;
function renderLabel(side){
 if(side===current)return;current=side;
 const l=label(side);
 document.querySelector('#cardNo').textContent=String(side+1).padStart(2,'0')+' / 04';
 document.querySelector('#seatZh').textContent=l.zh;document.querySelector('#seatEn').textContent=l.en;
 document.querySelector('#textZh').textContent=l.textZh;document.querySelector('#textEn').textContent=l.textEn;
 const art=document.querySelector('#panelArt');art.src='sandtable/panel-'+l.image+'.png';art.alt=l.zh+'原展签 / '+l.en+' original exhibition label';
 tabs.forEach((t,i)=>t.setAttribute('aria-pressed',String(i===side)));
 document.querySelector('#placard').dataset.side=l.image;
}
function turnTo(side){
 const target=(side%4+4)%4*STEP;
 targetAngle=target+Math.round((angle-target)/TAU)*TAU;targetPitch=.34;
 renderLabel((side%4+4)%4);
}
tabs.forEach((t,i)=>t.addEventListener('click',()=>turnTo(i)));
document.querySelector('#reset').addEventListener('click',()=>{turnTo(0);targetZoom=1;targetPitch=.34;});
const dialog=document.querySelector('#sourceDialog');
document.querySelector('#sourceOpen').addEventListener('click',()=>{document.querySelector('#sourceImage').src='sandtable/panel-'+label(current<0?0:current).image+'.png';dialog.showModal()});
document.querySelector('#sourceClose').addEventListener('click',()=>dialog.close());
dialog.addEventListener('click',e=>{if(e.target===dialog)dialog.close()});
renderLabel(0);
let renderer,dirty=true,lastFrame=performance.now(),lastDraw=[Infinity,Infinity,Infinity];
try{
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,alpha:true,powerPreference:'high-performance'});
}catch(e){document.querySelector('#loading').hidden=true;document.querySelector('#loading').style.display='none';document.querySelector('#error').hidden=false;throw e}
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));
renderer.setClearColor(0x000000,0);
renderer.outputColorSpace=THREE.SRGBColorSpace;
renderer.toneMapping=THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure=1.08;
renderer.clippingPlanes=[new THREE.Plane(new THREE.Vector3(0,1,0),-.20)];
const scene=new THREE.Scene();
// Match the original exhibit photography: real perspective, with a low elevated orbit.
const camera=new THREE.PerspectiveCamera(39,1,.1,80);
let orbitDistance=7.7;
const ambient=new THREE.HemisphereLight(0xffedcd,0x6f4a35,2.05);scene.add(ambient);
const key=new THREE.DirectionalLight(0xffecd0,3.0);key.position.set(6,9,7);scene.add(key);
const fill=new THREE.DirectionalLight(0xffd5a5,1.6);fill.position.set(-5,5,-4);scene.add(fill);
const frontFill=new THREE.DirectionalLight(0xffffff,.75);frontFill.position.set(0,2,10);scene.add(frontFill);
function loadModel(){
 document.querySelector('#error').hidden=true;const loading=document.querySelector('#loading');loading.style.display='';loading.classList.remove('hide');
 new GLTFLoader().load('sandtable/diorama.glb',gltf=>{
   const model=gltf.scene;model.position.set(-.0885,-3.20,-7.036);
   model.children.slice(-4).forEach(o=>{o.visible=false});scene.add(model);ready=true;dirty=true;loading.classList.add('hide');setTimeout(()=>{loading.style.display='none'},450);
 },undefined,e=>{console.error('Diorama load failed',e);loading.style.display='none';document.querySelector('#error').hidden=false});
}
document.querySelector('#retry').addEventListener('click',loadModel);
loadModel();
function resize(){
 let w=viewer.clientWidth,h=viewer.clientHeight;
 if(!w||!h)return;
 renderer.setSize(w,h,false);let aspect=w/h;camera.aspect=aspect;
 const verticalSpan=2*Math.tan(THREE.MathUtils.degToRad(camera.fov*.5));
 // Maintain a comfortably framed full diorama even on narrower screens.
 orbitDistance=Math.max(7.7,6.6/(verticalSpan*aspect),4.4/verticalSpan);
 camera.updateProjectionMatrix();dirty=true;
}
new ResizeObserver(resize).observe(viewer);resize();
canvas.addEventListener('pointerdown',e=>{
 if(e.button!==0&&e.pointerType==='mouse')return;
 dragging=true;moved=false;downX=lastX=e.clientX;downY=lastY=e.clientY;
 angle=targetAngle=angle;pitch=targetPitch=pitch;
 canvas.setPointerCapture(e.pointerId);
});
canvas.addEventListener('pointermove',e=>{
 if(!dragging)return;
 let dx=e.clientX-lastX,dy=e.clientY-lastY;lastX=e.clientX;lastY=e.clientY;
 if(Math.abs(e.clientX-downX)+Math.abs(e.clientY-downY)>4)moved=true;
 targetAngle-=dx*.010;targetPitch=Math.max(.18,Math.min(.72,targetPitch+dy*.004));
 angle=targetAngle;pitch=targetPitch;renderLabel(sector(angle));
});
function endDrag(e){
 if(!dragging)return;dragging=false;
 if(moved){targetAngle=Math.round(angle/STEP)*STEP;renderLabel(sector(targetAngle));}
 if(e&&canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);
}
canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
canvas.addEventListener('wheel',e=>{e.preventDefault();targetZoom=Math.min(1.43,Math.max(.7,targetZoom*Math.exp(-e.deltaY*.001)))},{passive:false});
canvas.addEventListener('dblclick',()=>{turnTo(sector(angle));targetZoom=1;targetPitch=.34});
canvas.addEventListener('keydown',e=>{if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();turnTo((sector(targetAngle)+(e.key==='ArrowRight'?1:-1)+4)%4)}else if(e.key==='+'||e.key==='='){targetZoom=Math.min(1.43,targetZoom+.10)}else if(e.key==='-'){targetZoom=Math.max(.7,targetZoom-.10)}});
function frame(now=performance.now()){
 requestAnimationFrame(frame);
 const dt=Math.min(.6,Math.max(0,(now-lastFrame)/1000));lastFrame=now;let f=reduceMotion?1:1-Math.exp(-dt/.145);
 if(!dragging){angle+=(targetAngle-angle)*f;pitch+=(targetPitch-pitch)*f;}
 zoom+=(targetZoom-zoom)*f;camera.zoom=zoom;camera.updateProjectionMatrix();
 const radius=orbitDistance,lookY=.70;
 camera.position.set(radius*Math.cos(pitch)*Math.sin(angle),lookY+radius*Math.sin(pitch),radius*Math.cos(pitch)*Math.cos(angle));
 camera.lookAt(0,lookY,0);
 if(dirty||Math.abs(angle-lastDraw[0])>.0006||Math.abs(pitch-lastDraw[1])>.0006||Math.abs(zoom-lastDraw[2])>.0006){renderer.render(scene,camera);lastDraw=[angle,pitch,zoom];dirty=false;}
 const deg=Math.round(normalize(angle)*180/Math.PI)%360;document.querySelector('#angle').textContent=String(deg).padStart(3,'0')+'°';
 // The panel changes continuously when dragging, and follows a selected tab while snapping.
 if(dragging)renderLabel(sector(angle));
}
frame();
window.__sandtable={get current(){return current},get angle(){return angle},get ready(){return ready},get zoom(){return zoom},get pitch(){return pitch},get cameraType(){return camera.type},get cameraDistance(){return orbitDistance},go:turnTo};
