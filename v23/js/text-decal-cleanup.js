// Remove a stray placeholder row from the first hall's transparent text decal.
// The authored model and every other glyph/texture remain intact.
function cleanFirstHallDecal(){
 const gallery=window.__showroom;
 if(!gallery)return;
 const {THREE,scene}=gallery;
 const object=scene.getObjectByName('TextDecal_00');
 if(!object)return;
 object.traverse(mesh=>{
  if(!mesh.isMesh)return;
  for(const material of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
   if(material?.name!=='TextDecalMat_00'||!material.map||material.userData.placeholderRemoved)continue;
   const source=material.map, image=source.image;
   if(!image||image.width!==1024||image.height!==740)continue;
   const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=740;
   const context=canvas.getContext('2d');context.drawImage(image,0,0);
   // Original alpha bounds: x=0..315, y=404..418; neighbouring lines begin at 437 and end at 381.
   context.clearRect(0,400,320,23);
   const texture=source.clone();
   texture.source=new THREE.Source(canvas);
   texture.needsUpdate=true;
   material.map=texture;
   if(material.emissiveMap===source)material.emissiveMap=texture;
   material.userData.placeholderRemoved=true;material.needsUpdate=true;
  }
 });
}
if(window.__showroomReady)cleanFirstHallDecal();
else window.addEventListener('museum:ready',cleanFirstHallDecal,{once:true});
