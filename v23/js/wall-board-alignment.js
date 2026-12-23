// Hall 2.3 — the sand-table interpretation wall. The three information panels
// share one authored mesh; retain their dimensions and translate the whole
// group (including the red chapter banner) toward the gate by 1.35 m.
// The neighboring filler is wallpaper only (its UVs sample a blank pattern).
// Shorten that filler to preserve the wall seam without any panel overlap.
function alignSandTableBoards() {
  const gallery = window.__showroom;
  if (!gallery) return;
  const {scene, THREE} = gallery;
  const normalize = name => name.replace(/[ ._]/g, '');
  const find = name => {
    let found;
    scene.traverse(o => { if (!found && normalize(o.name) === normalize(name)) found = o; });
    return found;
  };
  const panel = find('Frame 21.002');
  const banner = find('展板_2.1_门外迎候 2.002');
  const filler = find('Frame 21.004');
  if (!panel || !banner || !filler || panel.userData.sandTableAligned) return;
  scene.updateMatrixWorld(true);
  const box = o => new THREE.Box3().setFromObject(o);
  const fits = (o, z) => Math.abs(box(o).getCenter(new THREE.Vector3()).z - z) < .15;
  if (!fits(panel, 6.23) || !fits(banner, 14.55) || !fits(filler, 17.96)) return;
  const delta = 1.35;
  const moveZ = (o, dz) => {
    const p = o.getWorldPosition(new THREE.Vector3());
    p.z += dz;
    o.parent.worldToLocal(p);
    o.position.copy(p);
    o.updateMatrixWorld(true);
  };
  const width = box(filler).getSize(new THREE.Vector3()).z;
  moveZ(panel, delta);
  moveZ(banner, delta);
  filler.scale.z *= (width - delta) / width;
  moveZ(filler, delta / 2);
  panel.userData.sandTableAligned = true;
  scene.updateMatrixWorld(true);
}
if (window.__showroomReady) alignSandTableBoards();
else window.addEventListener('museum:ready', alignSandTableBoards, {once:true});
