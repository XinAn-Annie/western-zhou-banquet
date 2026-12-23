
const specs = [
 {id:'xing',label:'邢侯簋 · 观器',url:'展品3d展示模型/邢侯簋.html',pos:[-3.87,3.3,51.10],mesh:'Object_6',kind:'exhibit',range:6.5},
 {id:'kang',label:'康侯簋 · 观器',url:'展品3d展示模型/康侯簋.html',pos:[3.75,3.3,51.18],mesh:'geometry_0.021',kind:'exhibit',range:6.5},
 {id:'guo',label:'虢季子白盘 · 观器',url:'展品3d展示模型/虢季子白盘.html',pos:[0.08,3.0,45.88],mesh:'geometry_0',kind:'exhibit',range:6.5},
 {id:'duo',label:'多友鼎 · 观器',url:'展品3d展示模型/多友鼎.html',pos:[-3.83,3.3,40.95],mesh:'geometry_0.001',kind:'exhibit',range:6.5},
 {id:'invitation',label:'领取邀请函',url:'邀请函.html',pos:[-5.38804,3.67671,5.93374],range:9},
 {id:'wine',label:'酒礼动画',url:'酒动画 透明底.html',pos:[-4.8,4.15,-9.5],range:7},
 {id:'quiz',label:'答题小游戏',url:'答题小游戏.html',pos:[4.7,4.1,-23.5],range:7},
 {id:'reward',label:'器物赏赐抽卡',url:'器物赏赐抽卡.html',pos:[0,4.8,-30.7],range:7},
 {id:'memory',label:'宴会记忆（可选）',url:'宴会记忆 透明底.html',pos:[0,5.1,-42.4],range:7}
];
const pins=document.createElement('div');pins.id='museum-hotspots';document.body.append(pins);
const tip=document.createElement('div');tip.id='museum-status';tip.textContent='靠近展项，点击红色互动点';tip.hidden=true;document.body.append(tip);
const dialog=document.createElement('div');dialog.id='museum-dialog';dialog.hidden=true;dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
dialog.innerHTML='<div class="museum-panel"><div class="museum-toolbar"><span id="museum-title"></span><button class="museum-close" type="button">返回展厅 ×</button></div><iframe title="展厅互动" allow="fullscreen" allowtransparency="true"></iframe></div>';
document.body.append(dialog);
const iframe=dialog.querySelector('iframe'), panel=dialog.querySelector('.museum-panel'), title=dialog.querySelector('#museum-title'), closeBtn=dialog.querySelector('.museum-close');
let active=null,lastPin=null, frame=null;
function close(){
 if(!active)return; active=null;dialog.hidden=true;dialog.classList.remove('exhibit');iframe.removeAttribute('src');window.__museumInteractionOpen=false;panel.style.left='';panel.style.top='';if(lastPin&&!lastPin.hidden)lastPin.focus({preventScroll:true});lastPin=null;
}
function open(spec,button){
 if(active) close();
 active=spec;lastPin=button||null;window.__museumInteractionOpen=true;window.dispatchEvent(new Event('museum:interaction-open'));
 title.textContent=spec.label;dialog.classList.toggle('exhibit',spec.kind==='exhibit');dialog.hidden=false;
 iframe.title=spec.label;iframe.src='./interactions/'+spec.url.split('/').map(encodeURIComponent).join('/');
 if(spec.kind==='exhibit'&&button) {
  const rect=button.getBoundingClientRect();
  const w=panel.offsetWidth,h=panel.offsetHeight;
  panel.style.left=Math.max(12,Math.min(innerWidth-w-12,rect.left+rect.width/2-w/2))+'px';
  panel.style.top=Math.max(44,Math.min(innerHeight-h-12,rect.top+rect.height/2-h/2))+'px';
 } else {panel.style.left='';panel.style.top='';}
 closeBtn.focus({preventScroll:true});
}
closeBtn.addEventListener('click',close);dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
function escape(e){if(e.key==='Escape'&&active){e.preventDefault();close();}}
document.addEventListener('keydown',escape);
iframe.addEventListener('load',()=>{try{iframe.contentDocument?.addEventListener('keydown',escape);}catch{}});
window.addEventListener('resize',()=>{if(active&&active.kind==='exhibit'){panel.style.left=Math.max(12,(innerWidth-panel.offsetWidth)/2)+'px';panel.style.top=Math.max(44,(innerHeight-panel.offsetHeight)/2)+'px';}});
for(const spec of specs){
 const b=document.createElement('button');b.type='button';b.className='museum-pin';b.hidden=true;b.dataset.interaction=spec.id;b.setAttribute('aria-label',spec.label);b.innerHTML='<span class="dot" aria-hidden="true"></span><span class="label"></span>';b.querySelector('.label').textContent=spec.label;b.addEventListener('click',()=>open(spec,b));pins.append(b);spec.button=b;
}
function start(){
 if(frame)return;const {THREE,camera,scene}=window.__showroom;
 const world=new THREE.Vector3(), view=new THREE.Vector3(), projected=new THREE.Vector3();
 for(const spec of specs){spec.anchor=new THREE.Vector3(...spec.pos);if(spec.mesh){const obj=scene.getObjectByName(spec.mesh);if(obj){const box=new THREE.Box3().setFromObject(obj);if(!box.isEmpty()){box.getCenter(spec.anchor);spec.anchor.y=box.max.y+.18;}}}}
 tip.hidden=false;
 function draw(){
  frame=requestAnimationFrame(draw);camera.updateMatrixWorld();
  for(const spec of specs){
   world.copy(spec.anchor);view.copy(world).applyMatrix4(camera.matrixWorldInverse); projected.copy(world).project(camera);
   const show=!active && view.z<-.3 && camera.position.distanceTo(world)<spec.range && Math.abs(projected.x)<.94 && Math.abs(projected.y)<.90 && projected.z>=-1 && projected.z<=1;
   spec.button.hidden=!show;
   if(show){spec.button.style.left=((projected.x+1)*innerWidth/2)+'px';spec.button.style.top=((1-projected.y)*innerHeight/2)+'px';}
  }
 }
 draw();
 // Local QA hook only; normal visitors interact with projected points.
 if(new URLSearchParams(location.search).has('interactionDebug')) window.__museumInteractions={specs,open:id=>{const s=specs.find(x=>x.id===id);if(s)open(s,s.button);},close};
}
if(window.__showroomReady)start();else window.addEventListener('museum:ready',start,{once:true});
