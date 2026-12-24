// Preset exhibition route. Camera poses use the gallery's Blender coordinates.
const ROUTE = Object.freeze([
  { title: '入场 · 礼器展区', en: 'Arrival · Ritual bronzes', position: [0, 4.8, 58], lookAt: [-1.6, 3.9, 50.5] },
  { title: '邢侯簋', en: 'Xing Hou gui', position: [0, 4.8, 53], lookAt: [-3.87, 3.55, 51.10] },
  { title: '康侯簋', en: 'Kang Hou gui', position: [0, 4.8, 52.8], lookAt: [3.75, 3.55, 51.18] },
  { title: '虢季子白盘', en: 'Guo Ji Zi Bai pan', position: [0, 4.8, 49.5], lookAt: [0.08, 3.25, 45.88] },
  { title: '多友鼎', en: 'Duo You ding', position: [1.65, 4.8, 41.5], lookAt: [-3.83, 3.55, 40.95] },
  { title: '穿过礼门', en: 'Through the ritual gate', position: [4.2, 4.8, 34], lookAt: [4.0, 4.25, 28] },
  { title: '迎宾之礼', en: 'Welcoming the guest', position: [0, 4.8, 28], lookAt: [-3.88, 4.1, 28.05] },
  { title: '揖让之礼', en: 'Ceremonial greetings', position: [0, 4.8, 23], lookAt: [3.31, 4.1, 24.02] },
  { title: '庭中列位', en: 'Taking one’s place', position: [0, 4.8, 16], lookAt: [4.87, 4.1, 10.69] },
  { title: '宴席沙盘', en: 'Banquet table', position: [0, 4.8, 13], lookAt: [0.03, 3.9, 9.42] },
  { title: '周朝衮服', en: 'Ceremonial robe', position: [-1, 4.8, 7.5], lookAt: [-5.08, 4.75, 6.4] },
  { title: '酒礼', en: 'Wine ritual', position: [0, 4.8, -6.4], lookAt: [-4.8, 4.15, -9.5] },
  { title: '宴饮答题', en: 'Banquet quiz', position: [0, 4.8, -20], lookAt: [4.7, 4.1, -23.5] },
  { title: '器物赏赐', en: 'Royal gifts', position: [0, 4.8, -26.5], lookAt: [0, 4.8, -30.7] },
  { title: '宴会记忆', en: 'Feast memories', position: [0, 4.8, -39], lookAt: [0, 5.1, -42.4] },
  { title: '留言交流', en: 'Leave a note', position: [3, 4.8, -43], lookAt: [7.4, 2.8, -44.5] },
]);

function poseFor(THREE, stop) {
  const position = new THREE.Vector3(...stop.position);
  const direction = new THREE.Vector3(...stop.lookAt).sub(position);
  return {
    position,
    yaw: Math.atan2(-direction.x, -direction.z),
    pitch: Math.atan2(direction.y, Math.hypot(direction.x, direction.z)),
  };
}

function shortestAngle(from, to) {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}

export function installGuidedTour({ THREE, camera, snapToStart = true }) {
  const poses = ROUTE.map((stop) => poseFor(THREE, stop));
  const reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  const state = {
    index: 0,
    moving: false,
    elapsed: 0,
    duration: reducedMotion ? 0 : 1.25,
    from: null,
    to: null,
  };

  const panel = document.createElement('section');
  panel.id = 'guided-tour';
  panel.setAttribute('aria-label', '预设展览动线 / Guided exhibition route');
  panel.innerHTML = [
    '<div class="tour-eyebrow">展览动线 <span lang="en">GUIDED TOUR</span></div>',
    '<div class="tour-stop" aria-live="polite"></div>',
    '<div class="tour-progress" aria-hidden="true"><span></span></div>',
    '<div class="tour-controls">',
    '  <button class="tour-back" type="button" aria-label="沿动线返回上一处">‹<small>返回</small></button>',
    '  <span class="tour-instruction">滚轮向前走 · 向后退<br><span lang="en">Forward to continue · Back to return</span></span>',
    '  <button class="tour-forward" type="button" aria-label="沿动线前进到下一处">›<small>前进</small></button>',
    '</div>',
  ].join('');
  document.body.append(panel);
  const stopEl = panel.querySelector('.tour-stop');
  const progressEl = panel.querySelector('.tour-progress span');
  const backButton = panel.querySelector('.tour-back');
  const forwardButton = panel.querySelector('.tour-forward');

  function updatePanel() {
    const stop = ROUTE[state.index];
    stopEl.innerHTML = '';
    const title = document.createElement('strong');
    title.textContent = stop.title;
    const en = document.createElement('small');
    en.lang = 'en';
    en.textContent = stop.en;
    stopEl.append(title, en);
    progressEl.style.width = `${((state.index + 1) / ROUTE.length) * 100}%`;
    backButton.disabled = state.index === 0 || state.moving;
    forwardButton.disabled = state.index === ROUTE.length - 1 || state.moving;
  }

  function currentPose() {
    return {
      position: camera.position.clone(),
      yaw: camera.rotation.y,
      pitch: camera.rotation.x,
    };
  }

  function goTo(index) {
    if (state.moving || window.__museumInteractionOpen) return;
    const nextIndex = THREE.MathUtils.clamp(index, 0, ROUTE.length - 1);
    if (nextIndex === state.index) return;
    state.from = currentPose();
    state.to = poses[nextIndex];
    state.elapsed = 0;
    state.index = nextIndex;
    state.moving = true;
    updatePanel();
  }

  function step(direction) {
    goTo(state.index + direction);
  }

  backButton.addEventListener('click', () => step(-1));
  forwardButton.addEventListener('click', () => step(1));

  document.addEventListener('wheel', (event) => {
    if (!window.__showroomReady || window.__museumInteractionOpen || event.ctrlKey) return;
    if (Math.abs(event.deltaY) < Math.abs(event.deltaX) || event.deltaY === 0) return;
    event.preventDefault();
    if (!state.moving) step(event.deltaY < 0 ? 1 : -1);
  }, { passive: false });

  document.addEventListener('keydown', (event) => {
    if (window.__museumInteractionOpen || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target instanceof HTMLElement && event.target.closest('button, input, textarea, select, iframe')) return;
    if (event.code === 'ArrowDown' || event.code === 'PageDown') {
      event.preventDefault();
      step(1);
    } else if (event.code === 'ArrowUp' || event.code === 'PageUp') {
      event.preventDefault();
      step(-1);
    }
  });

  if (snapToStart) {
    camera.position.copy(poses[0].position);
    camera.rotation.set(poses[0].pitch, poses[0].yaw, 0);
  }
  updatePanel();

  return {
    route: ROUTE,
    step,
    get index() { return state.index; },
    update(dt) {
      if (!state.moving || window.__museumInteractionOpen) return;
      state.elapsed += dt;
      const raw = state.duration === 0 ? 1 : Math.min(1, state.elapsed / state.duration);
      const t = raw * raw * (3 - 2 * raw);
      camera.position.lerpVectors(state.from.position, state.to.position, t);
      camera.rotation.set(
        THREE.MathUtils.lerp(state.from.pitch, state.to.pitch, t),
        state.from.yaw + shortestAngle(state.from.yaw, state.to.yaw) * t,
        0,
      );
      if (raw >= 1) {
        state.moving = false;
        updatePanel();
      }
    },
  };
}
