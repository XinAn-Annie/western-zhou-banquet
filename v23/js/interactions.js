
const specs = [
 {id:'xing',en:'Xing Hou gui',label:'邢侯簋 · 观器',url:'展品3d展示模型/邢侯簋.html',pos:[-3.87,3.3,51.10],mesh:'Object_6',kind:'exhibit',range:6.5},
 {id:'kang',en:'Kang Hou gui',label:'康侯簋 · 观器',url:'展品3d展示模型/康侯簋.html',pos:[3.75,3.3,51.18],mesh:'geometry_0.021',kind:'exhibit',range:6.5},
 {id:'guo',en:'Guo Ji Zi Bai pan',label:'虢季子白盘 · 观器',url:'展品3d展示模型/虢季子白盘.html',pos:[0.08,3.0,45.88],mesh:'geometry_0',kind:'exhibit',range:6.5},
 {id:'duo',en:'Duo You ding',label:'多友鼎 · 观器',url:'展品3d展示模型/多友鼎.html',pos:[-3.83,3.3,40.95],mesh:'geometry_0.001',kind:'exhibit',range:6.5},
 {id:'invitation',en:'Receive invitation',label:'领取邀请函',url:'邀请函.html',pos:[-5.38804,3.67671,5.93374],range:9},
 {id:'wine',en:'Wine ritual',label:'酒礼动画',url:'酒动画 透明底.html',pos:[-4.8,4.15,-9.5],range:7},
 {id:'quiz',en:'Banquet quiz',label:'答题小游戏',url:'答题小游戏.html',pos:[4.7,4.1,-23.5],range:7},
 {id:'reward',en:'Draw a royal gift',label:'器物赏赐抽卡',url:'器物赏赐抽卡.html',pos:[0,4.8,-30.7],range:7},
 {id:'memory',en:'Feast memories',label:'宴会记忆',url:'宴会记忆 透明底.html',pos:[0,5.1,-42.4],range:7}
];
const pins=document.createElement('div');pins.id='museum-hotspots';document.body.append(pins);
const tip=document.createElement('div');tip.id='museum-status';tip.innerHTML='靠近展项，点击红色互动点<br><span lang="en">Approach an exhibit and select a red hotspot.</span>';tip.hidden=true;document.body.append(tip);
const dialog=document.createElement('div');dialog.id='museum-dialog';dialog.hidden=true;dialog.setAttribute('role','dialog');dialog.setAttribute('aria-modal','true');
dialog.innerHTML='<div class="museum-panel"><div class="museum-toolbar"><span id="museum-title"></span><button class="museum-close" type="button">返回展厅 ×<small lang="en">Back to gallery</small></button></div><iframe title="展厅互动" allow="fullscreen" allowtransparency="true"></iframe></div>';
document.body.append(dialog);
const iframe=dialog.querySelector('iframe'), panel=dialog.querySelector('.museum-panel'), title=dialog.querySelector('#museum-title'), closeBtn=dialog.querySelector('.museum-close');
let active=null,lastPin=null, frame=null;
function close(){
 if(!active)return; active=null;dialog.hidden=true;dialog.classList.remove('exhibit','invitation');iframe.removeAttribute('src');window.__museumInteractionOpen=false;panel.style.left='';panel.style.top='';if(lastPin&&!lastPin.hidden)lastPin.focus({preventScroll:true});lastPin=null;
}
function open(spec,button){
 if(active) close();
 active=spec;lastPin=button||null;window.__museumInteractionOpen=true;window.dispatchEvent(new Event('museum:interaction-open'));
 title.textContent=spec.label+' · '+spec.en;dialog.classList.toggle('exhibit',spec.kind==='exhibit');dialog.classList.toggle('invitation',spec.id==='invitation');dialog.hidden=false;
 iframe.title=spec.label+' | '+spec.en;iframe.src='./interactions/'+spec.url.split('/').map(encodeURIComponent).join('/');
 panel.style.left='';panel.style.top='';
 closeBtn.focus({preventScroll:true});
}
window.addEventListener('message',e=>{if(active?.id==='invitation'&&e.source===iframe.contentWindow&&e.origin===location.origin&&e.data?.type==='zhou:invitation-accepted')close();});
closeBtn.addEventListener('click',close);dialog.addEventListener('click',e=>{if(e.target===dialog)close()});
function escape(e){if(e.key==='Escape'&&active){e.preventDefault();close();}}
document.addEventListener('keydown',escape);
iframe.addEventListener('load',()=>{try{iframe.contentDocument?.addEventListener('keydown',escape);}catch{}});
for(const spec of specs){
 const b=document.createElement('button');b.type='button';b.className='museum-pin';b.hidden=true;b.dataset.interaction=spec.id;b.setAttribute('aria-label',spec.label+' | '+spec.en);b.innerHTML='<span class="dot" aria-hidden="true"></span><span class="label"></span>';b.querySelector('.label').textContent=spec.label;const en=document.createElement('small');en.lang='en';en.textContent=spec.en;b.querySelector('.label').append(en);b.addEventListener('click',()=>open(spec,b));pins.append(b);spec.button=b;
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
   if(show){spec.button.classList.toggle('label-left',projected.x>.52);spec.button.style.left=((projected.x+1)*innerWidth/2)+'px';spec.button.style.top=((1-projected.y)*innerHeight/2)+'px';}
  }
 }
 draw();
 // Local QA hook only; normal visitors interact with projected points.
 const previewParams=new URLSearchParams(location.search); if(previewParams.has('interactionDebug')){window.__museumInteractions={specs,open:id=>{const s=specs.find(x=>x.id===id);if(s)open(s,s.button);},close};const preview=specs.find(s=>s.id===previewParams.get('preview'));if(preview)requestAnimationFrame(()=>open(preview,null));}
}
if(window.__showroomReady)start();else window.addEventListener('museum:ready',start,{once:true});
