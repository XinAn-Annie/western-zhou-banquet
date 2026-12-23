// v23 — local display-case illumination for the three Royal Gift bronzes.
// Exact authored GLB cap: 立方体.063, AABB X[-2.328,2.097],Y[6.055,6.879],Z[-32.294,-30.983].
// Bronzes geometry_0.019/.020/.022 are directly below it at Y[3.488,4.314].
// A horizontal, narrow RectAreaLight is just beneath the wooden cap and
// emits vertically down; no global exposure/material or existing light changes.
function installRewardCabinetLight() {
  const showroom = window.__showroom;
  if (!showroom?.scene || !showroom?.THREE) return;
  const {scene, THREE} = showroom;
  const name = 'RoyalGiftCabinetDownlight';
  if (scene.getObjectByName(name)) return;
  const lamp = new THREE.RectAreaLight(0xffebd0, 3.0, 3.92, 0.80);
  lamp.name = name;
  lamp.position.set(-0.1154, 6.025, -31.50);
  // Local -Z becomes world -Y; local width X stays along the wooden cap.
  lamp.rotation.x = -Math.PI / 2;
  scene.add(lamp);
  console.info('[展厅] 三件赏赐青铜器展柜局部下照面光已就绪');
}
if (window.__showroomReady) installRewardCabinetLight();
else window.addEventListener('museum:ready', installRewardCabinetLight, { once: true });