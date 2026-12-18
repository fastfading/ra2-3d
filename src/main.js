// RA2 · 3D 重制档案 — 磁爆线圈 & 光棱塔
// Pure Three.js runtime: procedural models, PBR materials, PMREM environment,
// bloom + grading, procedural lightning and prism-beam effects, interactive HUD.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { buildEnvironment } from './env.js';
import { createMaterials } from './materials.js';
import { buildPrismTower } from './models/prismTower.js';
import { buildTeslaCoil } from './models/teslaCoil.js';
import { buildDiorama } from './models/diorama.js';
import { PrismBeamFX } from './fx/prismBeam.js';
import { BurstSystem, Motes } from './fx/particles.js';
import { LAYOUT, VIEWS } from './layout.js';
import { easeInOutCubic } from './models/helpers.js';

// Reference thumbnails are external, optimized assets loaded lazily only when the
// reference modal is opened — keeps the first paint small on mobile networks.
const refTeslaSkaAra = './assets/ref-tesla-skaara.jpg';
const refTeslaAslett = './assets/ref-tesla-aslett.jpg';
const refTeslaGireada = './assets/ref-tesla-gireada.jpg';
const refPrismSkaAra = './assets/ref-prism-skaara.jpg';
const refPrismDedmen = './assets/ref-prism-dedmen.jpg';

// ------------------------------------------------------------------ content data
// Fresh online references (retrieved Dec 2026 from Sketchfab public pages) used
// purely for proportion / silhouette comparison. No local legacy files are used.
const REFS = {
  tesla: [
    { src: refTeslaSkaAra, title: '磁爆线圈 · Ska-Ara（Sketchfab）', desc: 'H : 底宽 ≈ 2.2 : 1；四只高红爪、三层镀铬环、细颈与大球顶。' },
    { src: refTeslaAslett, title: 'Red Alert Tesla Coil · Ashley Aslett', desc: '贯穿三层线圈环的中柱、大尺寸抛光球体与放电姿态。' },
    { src: refTeslaGireada, title: 'Tesla Coil Red Alert 2 · Gireada 白模', desc: '白模下更容易核对：爪板倾角、线圈环直径与球体占比。' },
  ],
  prism: [
    { src: refPrismSkaAra, title: '光棱塔灯笼罩方案 · Ska-Ara（网上新检索）', desc: '本轮曾据此重做灯笼罩版本；按反馈已恢复前一版光棱塔（高塔身 + 八片棱镜冠），此图仅留作对照。' },
    { src: refPrismDedmen, title: 'RA2 Prism Tower · dedmen（网上新检索）', desc: '底座与细长能量柱的比例对照；最终光棱塔已恢复为前一版造型。' },
  ],
};
REFS.overview = [...REFS.tesla, ...REFS.prism];

const INFO = {
  overview: {
    accent: '#e9b43a',
    chip: 'RA2 · DUAL SHOWCASE',
    title: '双塔全景',
    en: 'TESLA COIL × PRISM TOWER',
    role: '苏盟标志性防御建筑 · 纯 Three.js 程序化重制',
    desc: '左侧是苏军磁爆线圈，右侧是盟军光棱塔。两塔高度基本齐平；光棱塔已恢复为前一版高塔身 + 八片棱镜冠造型；磁爆线圈加高到与光棱塔等高，三层铬环上移、自下而上逐层收小且间距分明。所有模型、材质、贴图、天空、闪电与光束均由代码实时生成。',
    html: `<div class="dual-list">
      <button class="dual-card t" data-goto="tesla"><small>SOVIET · 苏军</small><strong>磁爆线圈</strong><em>高压电弧 · 链式放电</em></button>
      <button class="dual-card p" data-goto="prism"><small>ALLIED · 盟军</small><strong>光棱塔</strong><em>棱镜聚焦 · 天际光束</em></button>
    </div>`,
    skill: '双塔齐射', fireClass: 'overview',
  },
  tesla: {
    accent: '#ff5b3f',
    chip: 'SOVIET · 苏维埃',
    title: '磁爆线圈',
    en: 'TESLA COIL',
    role: '基地防御 / 反装甲电击塔',
    desc: '苏军标志性的高压电防御塔，塔高与右侧光棱塔基本齐平。四只高耸的红色装甲爪环抱深灰电机鼓座与粗黑馈线管；三层抛光铬环位置靠上、自下而上逐层收小，彼此间隔分明，由辐条固定在绕有锥形铜线圈的中心柱上；细颈托起大尺寸抛光金属球。开火时，球顶向目标释放锯齿状链式电弧。',
    stats: [['威力', 92], ['射程', 66], ['充能', 82]],
    tags: ['三层铬环', '高红爪基座', '链式电弧', '大球顶'],
    skill: '释放磁暴', fireClass: '',
  },
  prism: {
    accent: '#5bd6ff',
    chip: 'ALLIED · 盟军',
    title: '光棱塔',
    en: 'PRISM TOWER',
    role: '基地防御 / 光棱聚焦激光塔',
    desc: '盟军光棱科技的防御结晶。深钴蓝的八角装甲基座托起白银色塔身，六道青蓝发光玻璃槽环绕柱体；柱头之上，八片多面棱镜叶片向外张开，包裹着发光的晶体核心与环绕的碎晶。充能后，核心向天空射出一道高能光棱。',
    stats: [['威力', 88], ['射程', 82], ['聚焦', 76]],
    tags: ['棱镜折射', '聚焦光束', '水晶核心', '盟军蓝白配色'],
    skill: '发射光棱', fireClass: 'prism',
  },
};

const VIEW_LABELS = {
  overview: { hero: '主视角', front: '正面', top: '俯瞰', low: '低机位' },
  tesla: { hero: '英雄视角', front: '正面', detail: '特写', low: '低机位' },
  prism: { hero: '英雄视角', front: '正面', detail: '特写', low: '低机位' },
};

const $ = (s) => document.querySelector(s);

const state = {
  mode: 'overview', viewKey: 'hero', autoRotate: false, tween: null,
  busyT: 0, shake: 0, errors: [], time: 0, lowQuality: false, paused: false,
};
let renderer, scene, camera, controls, composer, bloomPass, gradePass, clock;
let env, M, world, diorama, tesla, prism, bursts, beam, motes;
let ui, tmpV;

// ------------------------------------------------------------------ camera tweening
// Resolve a view preset for the current aspect ratio. On portrait screens the camera
// backs away (so the diorama fits horizontally) and aims a little lower so the towers
// sit in the free band between the header and the info card.
function resolveView(viewName) {
  const base = VIEWS[state.mode][viewName];
  if (!base) return null;
  const aspect = window.innerWidth / Math.max(1, window.innerHeight);
  if (aspect >= 0.95) return base;
  // Hand-tuned portrait hero shots: both towers sit in the free band above the info card.
  if (viewName === 'hero') {
    if (state.mode === 'overview') return { pos: [1.6, 5.0, 36.6], target: [0.05, -0.15, -0.12], fov: 34 };
    if (state.mode === 'tesla') return { pos: [-1.35, 3.16, 22.1], target: [-2.45, 1.66, -0.12], fov: 36 };
    if (state.mode === 'prism') return { pos: [1.4, 3.0, 18.2], target: [2.45, 1.84, -0.12], fov: 37 };
  }
  const f = Math.min(2.6, 1.25 / aspect);
  const baseTarget = new THREE.Vector3(...base.target);
  const target = baseTarget.clone();
  target.x = state.mode === 'overview' ? baseTarget.x * 0.15 : (state.mode === 'tesla' ? -2.45 : 2.45);
  const pos = new THREE.Vector3(...base.pos).sub(baseTarget).multiplyScalar(f).add(target);
  const halfH = pos.distanceTo(target) * Math.tan((base.fov * Math.PI) / 360);
  target.y -= 0.2 * halfH;
  return { pos: pos.toArray(), target: target.toArray(), fov: base.fov };
}

function flyTo(view, instant = false, dur = 1.15) {
  if (!view) return;
  const v = resolveView(view);
  if (!v) return;
  state.viewKey = view;
  updateChips();
  if (instant) {
    state.tween = null;
    controls.enabled = true;
    camera.position.set(...v.pos);
    controls.target.set(...v.target);
    camera.fov = v.fov; camera.updateProjectionMatrix();
    controls.update();
    return;
  }
  state.tween = {
    t: 0, dur,
    p0: camera.position.clone(), p1: new THREE.Vector3(...v.pos),
    t0: controls.target.clone(), t1: new THREE.Vector3(...v.target),
    f0: camera.fov, f1: v.fov,
  };
  controls.enabled = false;
}

function setCamera(pos, target, fov = null, instant = true) {
  state.tween = null; controls.enabled = true;
  camera.position.set(pos[0], pos[1], pos[2]);
  controls.target.set(target[0], target[1], target[2]);
  if (fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
  controls.update();
}

// ------------------------------------------------------------------ UI
function renderInfo() {
  const info = INFO[state.mode];
  ui.infoCard.style.setProperty('--accent', info.accent);
  let html = `<span class="faction"><i></i>${info.chip}</span>
    <div class="info-title"><h1>${info.title}</h1><span class="en">${info.en}</span></div>
    <div class="info-role">${info.role}</div>
    <p class="info-desc">${info.desc}</p>`;
  if (info.stats) {
    html += `<div class="stats">${info.stats.map(([k, v]) => `<div class="stat"><span>${k}</span><div class="bar"><i style="--w:${v}%"></i></div><b>${v}</b></div>`).join('')}</div>`;
  } else if (info.html) {
    html += info.html;
  }
  if (info.tags) html += `<div class="info-tags">${info.tags.map((t) => `<span>${t}</span>`).join('')}</div>`;
  ui.infoCard.classList.add('swap');
  clearTimeout(renderInfo._t);
  renderInfo._t = setTimeout(() => {
    ui.infoCard.innerHTML = html;
    ui.infoCard.classList.remove('swap');
    ui.infoCard.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.goto, 'hero')));
  }, 140);
}

function updateChips() {
  const labels = VIEW_LABELS[state.mode];
  ui.viewChips.innerHTML = Object.keys(VIEWS[state.mode]).map((k) =>
    `<button class="chip${state.viewKey === k ? ' active' : ''}" data-view="${k}">${labels[k] || k}</button>`).join('');
  ui.viewChips.querySelectorAll('.chip').forEach((b) => b.addEventListener('click', () => { flyTo(b.dataset.view); }));
}

function setMode(mode, view = 'hero', instant = false) {
  if (!INFO[mode]) return;
  state.mode = mode;
  ui.tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === mode));
  renderInfo();
  updateChips();
  const info = INFO[mode];
  ui.fireBtn.classList.toggle('prism', info.fireClass === 'prism');
  ui.fireBtn.classList.toggle('overview', info.fireClass === 'overview');
  ui.fireLabel.textContent = info.skill;
  flyTo(view, instant);
}

function triggerFire() {
  if (!window.__ra2.ready) return;
  const mode = state.mode;
  state.shake = 1;
  if (mode === 'overview' || mode === 'prism') {
    prism.group.updateMatrixWorld(true);
    const origin = prism.getCrownWorld(new THREE.Vector3());
    beam.trigger(origin, new THREE.Vector3(LAYOUT.PRISM.x, 0.06, LAYOUT.PRISM.z));
  }
  if (mode === 'overview' || mode === 'tesla') {
    tesla.fire();
  }
  state.busyT = Math.max(state.busyT, mode === 'prism' ? 2.35 : mode === 'tesla' ? 2.7 : 2.85);
}

function toggleRotate(force) {
  state.autoRotate = force === undefined ? !state.autoRotate : !!force;
  controls.autoRotate = state.autoRotate;
  ui.rotateBtn.classList.toggle('on', state.autoRotate);
}

function openRefs(open = true) {
  if (open) {
    const arr = REFS[state.mode] || REFS.overview;
    const modeName = state.mode === 'overview' ? '双塔' : INFO[state.mode].title;
    ui.refTitle.innerHTML = `比例参考 · ${modeName} <small>ONLINE PROPORTION REFERENCES · SKETCHFAB</small>`;
    ui.refGrid.innerHTML = arr.map((r) => `<figure class="ref-item"><div class="imgwrap"><img src="${r.src}" alt="${r.title}" loading="lazy" decoding="async" width="900" height="506"></div><figcaption><b>${r.title}</b>${r.desc}</figcaption></figure>`).join('');
    ui.modal.classList.remove('hidden');
  } else {
    ui.modal.classList.add('hidden');
  }
}

function bindUI() {
  ui = {
    ui: $('#ui'), infoCard: $('#info-card'), viewChips: $('#view-chips'), fireBtn: $('#fire-btn'), fireLabel: $('#fire-label'),
    rotateBtn: $('#rotate-btn'), refBtn: $('#ref-btn'), modal: $('#ref-modal'), refGrid: $('#ref-grid'), refTitle: $('#ref-title'),
    refClose: $('#ref-close'), curtain: $('#curtain'), fpsTag: $('#fps-tag'), tabBtns: Array.from(document.querySelectorAll('#mode-tabs button')),
  };
  ui.tabBtns.forEach((b) => b.addEventListener('click', () => setMode(b.dataset.mode, 'hero')));
  ui.fireBtn.addEventListener('click', triggerFire);
  ui.rotateBtn.addEventListener('click', () => toggleRotate());
  ui.refBtn.addEventListener('click', () => openRefs(true));
  ui.refClose.addEventListener('click', () => openRefs(false));
  ui.modal.addEventListener('click', (e) => { if (e.target === ui.modal) openRefs(false); });

  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    const k = e.key.toLowerCase();
    if (k === '0') setMode('overview', 'hero');
    else if (k === '1') setMode('tesla', 'hero');
    else if (k === '2') setMode('prism', 'hero');
    else if (k === 'f' || k === ' ') { e.preventDefault(); triggerFire(); }
    else if (k === 'r') flyTo('hero');
    else if (k === 'a') toggleRotate();
    else if (k === 'escape') openRefs(false);
  });
  // double click canvas resets current mode hero view
  renderer.domElement.addEventListener('dblclick', () => flyTo('hero'));
}

// ------------------------------------------------------------------ grade pass
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uVignette: { value: 0.46 }, uGrain: { value: 0.016 }, uPulse: { value: 0 },
  },
  vertexShader: `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uTime, uVignette, uGrain, uPulse;
    varying vec2 vUv;
    void main(){
      vec2 d = vUv - 0.5;
      // subtle chromatic fringe toward corners
      float r2 = dot(d, d);
      vec2 ca = d * r2 * 0.012;
      vec3 c;
      c.r = texture2D(tDiffuse, vUv + ca).r;
      c.g = texture2D(tDiffuse, vUv).g;
      c.b = texture2D(tDiffuse, vUv - ca).b;
      // filmic contrast & saturation
      float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
      c = mix(vec3(l), c, 1.09);
      c = (c - 0.5) * 1.035 + 0.5;
      // split-tone: warm highlights, cool shadows
      c += vec3(0.022, 0.010, -0.006) * smoothstep(0.45, 1.0, l);
      c += vec3(-0.010, 0.0, 0.024) * (1.0 - smoothstep(0.0, 0.45, l));
      // vignette + slight pulse brighten on skills
      float vig = 1.0 - smoothstep(0.38, 0.95, sqrt(r2) * 1.25) * uVignette;
      c *= vig * (1.0 + uPulse * 0.05);
      // grain
      float n = fract(sin(dot(vUv * vec2(1234.5, 5678.9) + fract(uTime) * 13.0, vec2(12.9898, 78.233))) * 43758.5453);
      c += (n - 0.5) * uGrain;
      gl_FragColor = vec4(max(c, 0.0), 1.0);
    }`,
};

// ------------------------------------------------------------------ init
async function init() {
  const canvas = $('#stage');
  // Adaptive quality: phones / coarse pointers default to a lighter mode (smaller DPR,
  // 1024 shadow map, 2x MSAA, fewer particles); force with ?quality=low|high.
  const qParam = new URLSearchParams(window.location.search).get('quality');
  const coarse = (window.matchMedia && window.matchMedia('(pointer: coarse)').matches) || Math.min(window.screen.width || 0, window.screen.height || 0) < 700;
  const lowQ = qParam === 'low' || (qParam !== 'high' && coarse);
  state.lowQuality = lowQ;
  renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false });
  const DPR = Math.min(window.devicePixelRatio || 1, lowQ ? 1.35 : 1.75);
  renderer.setPixelRatio(DPR);
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 0.98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.info.autoReset = false;

  scene = new THREE.Scene();
  state.mode = 'overview';
  const v0 = resolveView('hero');
  camera = new THREE.PerspectiveCamera(v0.fov, window.innerWidth / window.innerHeight, 0.08, 320);
  camera.position.set(...v0.pos);
  camera.fov = v0.fov; camera.updateProjectionMatrix();
  controls = new OrbitControls(camera, canvas);
  controls.target.set(...v0.target);
  controls.enableDamping = true; controls.dampingFactor = 0.075;
  controls.minDistance = 1.5; controls.maxDistance = 38;
  controls.minPolarAngle = 0.12; controls.maxPolarAngle = Math.PI * 0.53;
  controls.rotateSpeed = 0.72; controls.zoomSpeed = 0.85; controls.panSpeed = 0.7;
  controls.autoRotateSpeed = 0.55;
  controls.update();

  env = buildEnvironment(renderer, scene);
  if (lowQ) {
    env.key.shadow.mapSize.set(1024, 1024);
    if (env.key.shadow.map) { env.key.shadow.map.dispose(); env.key.shadow.map = null; }
  }
  M = createMaterials(renderer);

  world = new THREE.Group();
  scene.add(world);

  diorama = buildDiorama(M);
  world.add(diorama.group);

  bursts = new BurstSystem(scene, lowQ ? 260 : 560);
  motes = new Motes(scene, { count: lowQ ? 54 : 120, area: [5.6, 3.0, 2.6], center: [0, 2.1, 0], color: 0x9ecfff, size: 0.038, opacity: 0.55 });

  tesla = buildTeslaCoil(M, { bursts, onTargetHit: (idx) => diorama.onTargetHit(idx) });
  tesla.group.position.set(LAYOUT.TESLA.x, 0, LAYOUT.TESLA.z);
  world.add(tesla.group);

  prism = buildPrismTower(M);
  prism.group.position.set(LAYOUT.PRISM.x, 0, LAYOUT.PRISM.z);
  world.add(prism.group);
  prism.group.updateMatrixWorld(true);

  beam = new PrismBeamFX(scene, bursts);

  // post-processing
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: lowQ ? 2 : 4 });
  composer = new EffectComposer(renderer, rt);
  composer.addPass(new RenderPass(scene, camera));
  bloomPass = new UnrealBloomPass(new THREE.Vector2(window.innerWidth, window.innerHeight), 0.32, 0.55, 0.84);
  composer.addPass(bloomPass);
  gradePass = new ShaderPass(GradeShader);
  composer.addPass(gradePass);
  composer.addPass(new OutputPass());

  tmpV = new THREE.Vector3();
  clock = new THREE.Clock();

  bindUI();
  controls.addEventListener('start', () => {
    canvas.classList.add('dragging');
    if (!state.tween) { state.viewKey = null; updateChips(); }
  });
  controls.addEventListener('end', () => canvas.classList.remove('dragging'));

  window.addEventListener('resize', onResize);
  // initial UI without animation
  state.mode = 'overview';
  ui.tabBtns.forEach((b) => b.classList.toggle('active', b.dataset.mode === 'overview'));
  ui.infoCard.innerHTML = (() => { const info = INFO.overview; return `<span class="faction"><i></i>${info.chip}</span><div class="info-title"><h1>${info.title}</h1><span class="en">${info.en}</span></div><div class="info-role">${info.role}</div><p class="info-desc">${info.desc}</p>${info.html}`; })();
  ui.infoCard.style.setProperty('--accent', INFO.overview.accent);
  ui.infoCard.querySelectorAll('[data-goto]').forEach((b) => b.addEventListener('click', () => setMode(b.dataset.goto, 'hero')));
  ui.fireBtn.classList.add('overview');
  ui.fireLabel.textContent = INFO.overview.skill;
  updateChips();

  // first render + fade curtain
  renderer.compile(scene, camera);
  tick(0);
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  ui.curtain.classList.add('gone');
  window.__ra2.ready = true;
  // Offline repeat visits (HTTPS / localhost only; skipped on file://)
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  }
}

function onResize() {
  const w = window.innerWidth, h = window.innerHeight;
  camera.aspect = w / h; camera.updateProjectionMatrix();
  renderer.setSize(w, h, false);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
}

// ------------------------------------------------------------------ main loop
let fpsAccum = 0, fpsFrames = 0, fpsValue = 60, lastT = performance.now();
function tick(dt) {
  const t = state.time;
  // camera tween
  if (state.tween) {
    const tw = state.tween;
    tw.t += dt;
    const k = easeInOutCubic(Math.min(1, tw.t / tw.dur));
    camera.position.lerpVectors(tw.p0, tw.p1, k);
    controls.target.lerpVectors(tw.t0, tw.t1, k);
    camera.fov = tw.f0 + (tw.f1 - tw.f0) * k;
    camera.updateProjectionMatrix();
    if (k >= 1) { state.tween = null; controls.enabled = true; }
  }
  controls.update(dt);

  // timelines
  state.busyT = Math.max(0, state.busyT - dt);
  state.shake = Math.max(0, state.shake - dt * 2.2);
  const s = state.shake * state.shake;
  world.position.set((Math.random() - 0.5) * 0.032 * s, (Math.random() - 0.5) * 0.025 * s, (Math.random() - 0.5) * 0.02 * s);

  env.update(t);
  diorama.update(t, dt);
  prism.group.updateMatrixWorld(true);
  const crown = prism.getCrownWorld(tmpV);
  beam.update(t, dt, crown);
  prism.charge = beam.active ? beam.charge : prism.charge * Math.max(0, 1 - dt * 5);
  prism.fireT = beam.active ? beam.fire : prism.fireT * Math.max(0, 1 - dt * 5);
  prism.update(t, dt);
  tesla.update(t, dt);
  bursts.update(dt);
  motes.update(t);

  // dynamic bloom + grade pulse
  const fxPower = Math.max(tesla.fireAmt, beam.fire, beam.charge * 0.75);
  bloomPass.strength = 0.32 + Math.sin(t * 1.3) * 0.01 + fxPower * 0.15;
  gradePass.uniforms.uTime.value = t;
  gradePass.uniforms.uPulse.value = fxPower;
  if (ui) ui.fireBtn.classList.toggle('busy', state.busyT > 0);

  renderer.info.reset();
  composer.render();

  // fps counter
  const now = performance.now();
  const realDt = (now - lastT) / 1000; lastT = now;
  fpsAccum += realDt; fpsFrames++;
  if (fpsAccum > 0.6) {
    fpsValue = Math.round(fpsFrames / fpsAccum);
    fpsAccum = 0; fpsFrames = 0;
    if (ui && ui.fpsTag) ui.fpsTag.textContent = `${state.lowQuality ? 'LITE · ' : ''}WEBGL2 · ${fpsValue} FPS · ${(renderer.info.render.triangles / 1000).toFixed(0)}K TRIS`;
  }
}

function animate() {
  requestAnimationFrame(animate);
  const dt = Math.min(clock.getDelta(), 0.05);
  if (state.paused) return;            // deterministic frame stepping for video capture
  state.time += dt;
  tick(dt);
}

// ------------------------------------------------------------------ public API used by tests / screenshots
window.__ra2 = {
  ready: false,
  setMode(mode, view = 'hero', instant = true) { setMode(mode, view, instant); if (instant) tick(0); },
  setView(view, instant = true) { flyTo(view, instant); if (instant) tick(0); },
  fire() { triggerFire(); },
  toggleRotate(force) { toggleRotate(force); },
  setCamera(pos, target, fov = null, instant = true, render = true) { setCamera(pos, target, fov, instant); if (instant && render) tick(0); },
  pause() { state.paused = true; return state.time; },
  resume() { state.paused = false; clock.getDelta(); },
  advance(dt = 1 / 30) { state.time += dt; tick(dt); return state.time; },
  getTime() { return state.time; },
  toggleUI(show) { const uiEl = $('#ui'); uiEl.classList.toggle('hidden', !show); },
  openRefs(open = true) { openRefs(open); },
  hideCurtain() { const c = $('#curtain'); if (c) c.classList.add('gone'); },
  stats() {
    return {
      mode: state.mode, view: state.viewKey, fps: fpsValue,
      calls: renderer.info.render.calls, triangles: renderer.info.render.triangles,
      camera: { pos: camera.position.toArray(), target: controls.target.toArray(), fov: camera.fov },
      teslaBolts: tesla.bolts.length, teslaFiring: tesla.firing, beamActive: beam.active,
      autoRotate: state.autoRotate, lowQuality: state.lowQuality, errors: state.errors.slice(),
      ready: window.__ra2.ready,
    };
  },
  get scene() { return scene; }, get camera() { return camera; }, get renderer() { return renderer; }, get controls() { return controls; },
  get models() { return { diorama, tesla, prism, beam }; }, get THREE() { return THREE; },
  get composer() { return composer; }, get passes() { return { bloomPass, gradePass }; },
};

init().then(() => {
  clock.start();
  animate();
}).catch((err) => {
  console.error(err);
  window.__ra2.errors.push(String(err && err.stack || err));
  const c = document.querySelector('.curtain-inner');
  if (c) c.innerHTML = `<div class="c-badge">WEBGL ERROR</div><div class="c-title" style="font-size:22px;opacity:1;animation:none">无法初始化 3D 场景</div><div class="c-sub" style="opacity:1;animation:none;letter-spacing:.08em;max-width:520px;white-space:normal">${String(err.message || err)}</div>`;
});
