// Hall 3: two original gauze projection walls, numbered 1 and 2 in the brief.
// Preserve the model's UV crop, weave normal map, transparency and hall lighting.
// Source 1280x320 videos have letterbox bars; centre-crop to the authored
// 2048x416 texture ratio before applying the existing UVs.
export function installBanquetWallVideos(root, camera, THREE) {
  const targets = [
    { side: 'left',  material: 'Frame 6.007', mesh: 'Frame 6.008',  file:'banquet-wall-left.mp4' },
    { side: 'right', material: 'Frame 6.006', mesh: 'Frame 6.007',  file:'banquet-wall-right.mp4' }
  ];
  const entries = [];
  for (const spec of targets) {
    let wall = null;
    root.traverse(o => {
      if (o.isMesh && o.material?.name === spec.material) wall = o;
    });
    if (!wall) { console.warn('[宴会投影] 原墙面未找到 / Wall not found', spec); continue; }
    const original = wall.material;
    const map = original.map;
    const canvas = document.createElement('canvas');
    const ratio = (map?.image?.width && map?.image?.height)
      ? map.image.width / map.image.height : 2048 / 416;
    canvas.width = 1280;
    canvas.height = Math.round(canvas.width / ratio);
    const ctx = canvas.getContext('2d', {alpha:false});
    const video = document.createElement('video');
    video.src = './assets/' + spec.file;
    video.preload = 'auto';
    video.loop = true;
    video.defaultMuted = true;
    video.muted = true;
    video.playsInline = true;
    video.setAttribute('playsinline', '');
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.flipY = false;
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.generateMipmaps = false;
    if (map) {
      tex.wrapS = map.wrapS; tex.wrapT = map.wrapT;
      tex.offset.copy(map.offset); tex.repeat.copy(map.repeat);
      tex.center.copy(map.center); tex.rotation = map.rotation;
      tex.anisotropy = map.anisotropy;
      tex.channel = map.channel;
    }
    const material = original.clone();
    material.map = tex;
    material.name = spec.material + ' · Looping video';
    const entry = { ...spec, wall, original, material, video, tex, canvas, ctx,
      failed:false, starting:false, nextTry:0, frameKey:-1, assigned:false };
    entries.push(entry);
    video.addEventListener('error', () => {
      entry.failed = true;
      wall.material = original;
      console.warn('[宴会投影] 视频无法播放，保留原展板 / Video unavailable; keeping poster', spec.file, video.error);
    });
  }
  // Opt-in inspection hook, used for local QA only.
  if (new URLSearchParams(location.search).has('interactionDebug')) {
    window.__museumWallVideos = entries;
  }
  function update() {
    // Start shortly before entering this long gallery; stop decoding when
    // the visitor walks beyond it or backgrounds the tab.
    const nearby = camera.position.z < 9 && camera.position.z > -40 && !document.hidden;
    for (const e of entries) {
      const v = e.video;
      if (!nearby) { if (!v.paused) v.pause(); continue; }
      if (e.failed) continue;
      if (v.paused && !e.starting && performance.now() >= e.nextTry) {
        e.starting = true;
        v.play().catch(() => { e.nextTry = performance.now() + 1200; })
          .finally(() => { e.starting = false; if (document.hidden || camera.position.z >= 9 || camera.position.z <= -40) v.pause(); });
      }
      if (v.readyState < 2 || !v.videoWidth || !v.videoHeight) continue;
      const frameKey = Math.floor(v.currentTime * 24);
      if (frameKey === e.frameKey && e.assigned) continue;
      e.frameKey = frameKey;
      const targetRatio = e.canvas.width / e.canvas.height;
      let sx=0, sy=0, sw=v.videoWidth, sh=v.videoHeight;
      if (sw/sh < targetRatio) { sh = sw/targetRatio; sy = (v.videoHeight-sh)/2; }
      else { sw = sh*targetRatio; sx = (v.videoWidth-sw)/2; }
      e.ctx.drawImage(v, sx, sy, sw, sh, 0, 0, e.canvas.width, e.canvas.height);
      e.tex.needsUpdate = true;
      if (!e.assigned) {
        e.wall.material = e.material;
        e.assigned = true;
      }
    }
  }
  return update;
}
