// Restore the seven authentic face portraits from the original Figma illustration layers.
// Each PNG is registered to the existing GLB texture at its exact resolution.
// Only the punched face and white oval border were restored; all other source
// texture pixels are unchanged, including transparent backgrounds and garment art.
const figureTextures = new Map(Array.from({length:7},(_,i)=>[
  i ? `Group 79.${String(i).padStart(3,'0')}` : 'Group 79',
  `figure-${414+i}.png`
]));
async function restoreFigureFaces() {
  const gallery = window.__showroom;
  if (!gallery) return;
  const {scene,THREE} = gallery;
  const targets = new Map();
  scene.traverse(node=>{
    if (!node.isMesh) return;
    for (const mat of Array.isArray(node.material) ? node.material : [node.material]) {
      if (figureTextures.has(mat?.name) && mat.map && !mat.userData.originalFaceRestored) targets.set(mat.name,mat);
    }
  });
  const results = await Promise.allSettled([...targets].map(async([name,mat])=>{
    const old = mat.map;
    const image = new Image();
    image.src = new URL(`../assets/figure-faces/${figureTextures.get(name)}`,import.meta.url).href;
    await image.decode();
    if (image.width !== old.image.width || image.height !== old.image.height) throw new Error(`Face asset dimensions do not match ${name}`);
    const map = old.clone();
    map.source = new THREE.Source(image);
    map.needsUpdate = true;
    mat.map = map;
    if (mat.emissiveMap === old) mat.emissiveMap = map;
    if (mat.alphaMap === old) mat.alphaMap = map;
    mat.userData.originalFaceRestored = true;
    mat.needsUpdate = true;
    return name;
  }));
  const restored = results.filter(r=>r.status==='fulfilled').map(r=>r.value);
  window.__restoredFigureFaces = restored;
  if (results.some(r=>r.status==='rejected')) console.warn('[figure-faces]',results);
}
if (window.__showroomReady) restoreFigureFaces();
else window.addEventListener('museum:ready',restoreFigureFaces,{once:true});
