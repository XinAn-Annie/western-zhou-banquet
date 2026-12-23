// Cinema guestbook: a physical wall-mounted public canvas board.
import { fetchNotes, readCache, normalize, isNote } from './guestbook-data.js?v=1';
const WIDTH = 1340, HEIGHT = 1480;
const BOARD = {x: 7.50, y: 6.30, z: -44.50, width: 6.70, height: 7.40};

function hash(text) {
  let n=2166136261;
  for (const c of String(text)) { n = Math.imul(n ^ c.codePointAt(0),16777619) }
  return n >>> 0;
}
function rand(seed) {
  return () => { seed = (Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296 }
}
function paperPath(c,w,h,r) {
  c.beginPath();c.moveTo(0,0);
  for(let x=14;x<w-8;x+=17)c.lineTo(x,r()*7-3);
  c.lineTo(w,0);
  for(let y=16;y<h-8;y+=17)c.lineTo(w+r()*6-3,y);
  c.lineTo(w,h);
  for(let x=w-15;x>8;x-=17)c.lineTo(x,h+r()*7-3);
  c.lineTo(0,h);
  for(let y=h-14;y>7;y-=16)c.lineTo(r()*6-3,y);
  c.closePath();
}
function fineGrain(c,w,h,seed,strength=.09) {
  const r=rand(seed);
  c.save();
  for(let i=0;i<Math.floor(w*h/27);i++){
    c.fillStyle=r()<.5?'rgba(78,39,12,'+strength+')':'rgba(255,244,218,'+strength+')';
    c.fillRect(Math.floor(r()*w),Math.floor(r()*h),1+r()*2,1+r());
  }
  c.restore();
}
function bronzePattern(c,x,y,width,step=34) {
  c.save();c.translate(x,y);
  c.lineWidth=2;c.strokeStyle='#c2a16a';
  c.globalAlpha=.72;
  for(let a=0;a<width-step;a+=step){
    c.beginPath();c.moveTo(a,0);c.lineTo(a+step-2,0);c.lineTo(a+step-2,20);c.lineTo(a+6,20);c.lineTo(a+6,6);c.lineTo(a+step-9,6);c.lineTo(a+step-9,14);c.lineTo(a+12,14);c.stroke();
  }
  c.restore();
}
function splitText(c,text,maxWidth,lines=4) {
  // Break at characters, respecting spaces where available; never inject markup.
  const chars=Array.from(text.trim().replace(/\s+/g,' '));
  const result=[]; let current='';
  for(let i=0;i<chars.length;i++){
    const s=chars[i];
    if(c.measureText(current+s).width>maxWidth && current){
      if(result.length>=lines-1){
        let t=current.trimEnd();
        while(t&&c.measureText(t+'…').width>maxWidth)t=Array.from(t).slice(0,-1).join('');
        result.push(t+'…');return result;
      }
      result.push(current.trim());current=s.trimStart();
    }else current+=s;
  }
  if(current.trim())result.push(current.trim());
  return result;
}
function noteDate(v) {
  const d=new Date(v);return Number.isNaN(d.getTime())?'':d.toLocaleDateString('zh-CN',{year:'numeric',month:'2-digit',day:'2-digit'}).replace(/\//g,'.');
}
function note(c,n,x,y,w,h,i){
  const seed=hash(n.id||n.text),r=rand(seed);
  c.save();c.translate(x+w/2,y+h/2);c.rotate((r()-.5)*.045);c.translate(-w/2,-h/2);
  paperPath(c,w,h,r);
  c.shadowColor='#08050499';c.shadowBlur=15;c.shadowOffsetX=4;c.shadowOffsetY=9;
  const g=c.createLinearGradient(0,0,w,h);g.addColorStop(0,['#f2dfb6','#efdab4','#e8d0a2'][i%3]);g.addColorStop(1,'#d7b889');
  c.fillStyle=g;c.fill();c.shadowColor='transparent';
  c.save();c.clip();fineGrain(c,w,h,seed,.11);c.restore();
  // Small bronze pin at top; no faux signatures or invented visitor content.
  c.beginPath();c.arc(w/2,13,7,0,Math.PI*2);c.fillStyle='#72503a';c.fill();
  c.beginPath();c.arc(w/2-2,11,2.4,0,Math.PI*2);c.fillStyle='#d5bc8d';c.fill();
  c.strokeStyle='#b88d5d80';c.lineWidth=1;
  for(let k=0;k<4;k++){c.beginPath();c.moveTo(30,99+k*49);c.lineTo(w-30,99+k*49);c.stroke()}
  c.fillStyle='#302016';c.font='38px "KaiTi","STKaiti","SimSun",Georgia,serif';c.textAlign='left';c.textBaseline='alphabetic';
  const lines=splitText(c,n.text,w-65,4);
  lines.forEach((s,j)=>c.fillText(s,31,86+j*49));
  c.strokeStyle='#963729';c.lineWidth=2;c.strokeRect(w-69,h-55,36,33);
  c.fillStyle='#963729';c.font='15px "SimSun",serif';c.textAlign='center';c.fillText('留',w-51,h-34);
  c.fillStyle='#866348';c.font='18px Georgia,serif';c.textAlign='left';c.fillText(noteDate(n.createdAt),31,h-29);
  c.restore();
}
function drawBoard(canvas,notes,status='loading') {
  const c=canvas.getContext('2d',{alpha:false});
  const bg=c.createLinearGradient(0,0,WIDTH,HEIGHT);bg.addColorStop(0,'#70442c');bg.addColorStop(.35,'#38241b');bg.addColorStop(1,'#231812');
  c.fillStyle=bg;c.fillRect(0,0,WIDTH,HEIGHT);
  fineGrain(c,WIDTH,HEIGHT,1998,.15);
  // Raised lacquer frame with an inset brass key border.
  c.strokeStyle='#a57543';c.lineWidth=9;c.strokeRect(18,18,WIDTH-36,HEIGHT-36);
  c.strokeStyle='#dfb97c';c.lineWidth=2;c.strokeRect(30,30,WIDTH-60,HEIGHT-60);
  c.fillStyle='#51251e';c.fillRect(43,43,WIDTH-86,HEIGHT-86);
  const panel=c.createLinearGradient(43,43,WIDTH-43,HEIGHT-43);panel.addColorStop(0,'#73382b');panel.addColorStop(.7,'#4e211b');panel.addColorStop(1,'#351c18');c.fillStyle=panel;c.fillRect(49,49,WIDTH-98,HEIGHT-98);
  c.save();c.beginPath();c.rect(49,49,WIDTH-98,HEIGHT-98);c.clip();fineGrain(c,WIDTH,HEIGHT,2026,.07);c.restore();
  bronzePattern(c,79,66,1182);
  bronzePattern(c,79,HEIGHT-88,1182);
  c.fillStyle='#ead4aa';c.textAlign='center';c.textBaseline='alphabetic';
  c.font='700 91px "Songti SC","STSong","SimSun",serif';c.fillText('宴会回声',WIDTH/2,211);
  c.fillStyle='#d9b786';c.font='39px Georgia,"Times New Roman",serif';c.fillText('Voices across time',WIDTH/2,274);
  c.fillStyle='#f0d7b2';c.font='27px "Songti SC","SimSun",serif';c.fillText('留下一句心意，与古今宾客相遇',WIDTH/2,333);
  c.fillStyle='#d2af80';c.font='23px Georgia,serif';c.fillText('Leave a thought from your visit.',WIDTH/2,369);
  c.strokeStyle='#b0885180';c.lineWidth=1.5;c.beginPath();c.moveTo(108,396);c.lineTo(WIDTH-108,396);c.stroke();
  const recent=notes.slice(-6).reverse();
  const w=540,h=269,startX=112,startY=423,dx=578,dy=299;
  for(let i=0;i<6;i++) {
    const x=startX+(i%2)*dx, y=startY+Math.floor(i/2)*dy;
    if(recent[i]) note(c,recent[i],x,y,w,h,i);
    else {
      c.save();c.strokeStyle='#d7b58668';c.fillStyle='#e2c29c10';c.lineWidth=2;
      c.setLineDash([6,7]);c.fillRect(x+12,y+12,w-24,h-24);c.strokeRect(x+12,y+12,w-24,h-24);
      c.setLineDash([]);c.fillStyle='#d9b78666';c.font='26px "Songti SC","SimSun",serif';c.textAlign='center';
      c.fillText(i===0&&recent.length===0?'虚位以待':'',x+w/2,y+h/2-7);
      if(i===0&&recent.length===0){c.font='22px Georgia,serif';c.fillText('Your note belongs here',x+w/2,y+h/2+27)}
      c.restore();
    }
  }
  c.fillStyle='#e0c39b';c.font='25px "Songti SC","SimSun",serif';c.textAlign='center';c.fillText('点击红色互动点，书写留言',WIDTH/2,1358);
  c.fillStyle='#c6a579';c.font='19px Georgia,serif';c.fillText('Select the red hotspot to leave or read a message.',WIDTH/2,1385);
  c.fillStyle='#c6a579';c.font='16px Georgia,serif';c.fillText(status==='offline'?'暂时离线，展示已获取留言 · Offline, showing last fetched notes':status==='loading'?'连接留言墙中 · Connecting to guestbook':'最近六条公开留言 · Latest six public notes',WIDTH/2,1413);
}
export function installGuestbookBoard(scene,THREE,camera) {
  if(scene.getObjectByName('museum-guestbook-board'))return;
  const group=new THREE.Group();
  group.name='museum-guestbook-board';
  group.position.set(BOARD.x,BOARD.y,BOARD.z);
  group.rotation.y=-Math.PI/2;
  const rear = new THREE.Mesh(new THREE.BoxGeometry(BOARD.width,BOARD.height,.12),new THREE.MeshBasicMaterial({color:0x492c1b,toneMapped:false}));
  group.add(rear);
  const canvas=document.createElement('canvas');canvas.width=WIDTH;canvas.height=HEIGHT;
  const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;texture.anisotropy=8;
  const front=new THREE.Mesh(new THREE.PlaneGeometry(BOARD.width-.016,BOARD.height-.016),new THREE.MeshBasicMaterial({map:texture,toneMapped:false}));
  front.name='guestbook-note-surface';front.position.z=.061;group.add(front);
  scene.add(group);
  let digest='', notes=readCache(), status='loading', busy=false, lastTry=0, revision=0;
  const refresh=()=>{
    const key=JSON.stringify(notes)+status;
    if(key===digest)return;digest=key;drawBoard(canvas,notes,status);texture.needsUpdate=true;
    group.userData.noteCount=notes.length;group.userData.connectionStatus=status;
  };
  const sync=async(force=false)=>{
    if(busy||(!force&&Date.now()-lastTry<19000))return;
    if(!force&&camera&&camera.position.z>-38)return;
    busy=true;lastTry=Date.now();const previousRevision=revision;
    try{const fetched=await fetchNotes();if(previousRevision===revision)notes=fetched;status='online'}
    catch{status='offline'}
    finally{busy=false;refresh()}
  };
  refresh();sync(true);
  setInterval(()=>sync(),3000);
  window.addEventListener('focus',()=>sync(true));
  window.addEventListener('message',e=>{
    if(e.origin!==location.origin||e.data?.type!=='zhou:guestbook-updated')return;
    // The popup sends only a note already confirmed by its successful POST.
    if(isNote(e.data.note)){revision++;notes=normalize([...notes,e.data.note]);status='online';refresh()}
    sync(true)
  });
  if(document.fonts?.ready)document.fonts.ready.then(()=>{digest='';refresh()});
  if(new URLSearchParams(location.search).has('interactionDebug'))window.__museumGuestbook={group,canvas,refresh,sync,getNotes:()=>notes};
}
