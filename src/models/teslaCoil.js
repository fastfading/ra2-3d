// Soviet Tesla Coil — pure Three.js procedural geometry.
// Proportions (second revision after feedback): as tall as the Prism Tower
// (H ≈ 5.09 vs 5.10, H : base W ≈ 3.1 : 1) with four tall red armoured claw
// pylons, a dark motor drum with feeder pipes, THREE clearly separated
// polished-chrome toroids (0.22+ open dark gaps between rings) on a spoked
// central core with copper helix, a long slim neck and a large chrome sphere.
import * as THREE from 'three';
import {
  mesh, roundedBox, box, cyl, hexBolt, torus, ringY, lathe, extrudePoly, tubeAlong,
  helixPoints, glowSprite, shadow,
} from './helpers.js';
import { LAYOUT } from '../layout.js';

// ------------------------------------------------------------------ layout constants
const H = 5.13;                 // total height — matches the 5.10-tall Prism Tower
const SLAB_TOP = 0.115;
const CLAW_TOP = 1.55;
// Rings sit high on the tower and taper clearly upward:
// outer radii 0.700 → 0.585 → 0.470 (diameters 1.40 → 1.17 → 0.94),
// centres at 2.36 / 2.92 / 3.46, with 0.295 and 0.305 open gaps between them.
const RING_DEFS = [             // [y, majorR, tubeR]
  [2.36, 0.560, 0.140],
  [2.92, 0.460, 0.125],
  [3.46, 0.360, 0.110],
];
const RING_OUTER = RING_DEFS.map(([y, R, r]) => ({ y, R: R + r, r, tube: r }));
const SPHERE_Y = 4.52;
const SPHERE_R = 0.50;

// ------------------------------------------------------------------ textures
function makeEmblemTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.clearRect(0, 0, 256, 512);
  ctx.fillStyle = '#f1eadb';
  ctx.strokeStyle = '#f1eadb';
  // 5-point star (upper)
  const star = (cx, cy, R, r, rot = -Math.PI / 2) => {
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const rad = i % 2 ? r : R, a = rot + (i * Math.PI) / 5;
      const x = cx + Math.cos(a) * rad, y = cy + Math.sin(a) * rad;
      i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
    }
    ctx.closePath(); ctx.fill();
  };
  star(128, 128, 60, 24);
  // hammer & sickle (lower)
  ctx.save();
  ctx.translate(128, 342);
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  // sickle: crescent blade + handle
  ctx.lineWidth = 17;
  ctx.beginPath(); ctx.arc(2, -2, 60, -0.35 * Math.PI, 0.72 * Math.PI, false); ctx.stroke();
  ctx.lineWidth = 12;
  ctx.beginPath(); ctx.moveTo(30, 52); ctx.lineTo(62, 78); ctx.stroke();
  // hammer handle
  ctx.lineWidth = 15;
  ctx.beginPath(); ctx.moveTo(-56, 66); ctx.lineTo(36, -46); ctx.stroke();
  // hammer head
  ctx.save(); ctx.translate(40, -52); ctx.rotate(Math.PI / 4);
  ctx.fillRect(-32, -14, 64, 28);
  ctx.restore();
  ctx.restore();
  // weathering scratches (cut alpha slightly)
  ctx.globalCompositeOperation = 'destination-out';
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = 'rgba(0,0,0,' + (0.12 + Math.random() * 0.3) + ')';
    ctx.fillRect(Math.random() * 256, Math.random() * 512, 2 + Math.random() * 22, 1 + Math.random() * 3);
  }
  ctx.globalCompositeOperation = 'source-over';
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}

// ------------------------------------------------------------------ base assembly
function buildBase(M, emblemTex) {
  const g = new THREE.Group();
  const slabMat = M.concreteTop;

  // octagonal dark skirt + weathered concrete pad (base footprint W = 1.64 → H/W = 2.10)
  const skirt = mesh(new THREE.CylinderGeometry(0.80, 0.82, 0.052, 8), M.steelDark, 0, 0.026, 0);
  skirt.rotation.y = Math.PI / 8; g.add(skirt);
  const slab = mesh(new THREE.CylinderGeometry(0.755, 0.785, 0.078, 8), slabMat, 0, 0.074, 0);
  slab.rotation.y = Math.PI / 8; g.add(slab);
  g.add(ringY(0.788, 0.016, M.gunmetal, 0.105, 0, 0, 64, 8));
  // inset bolts on pad cardinals
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2;
    const b = hexBolt(0.024, 0.022, M.gunmetal);
    b.position.set(Math.cos(a) * 0.68, 0.12, Math.sin(a) * 0.68); g.add(b);
  }

  // ---- four tall red armoured claw pylons (diagonals)
  const clawPts = [
    [-0.20, 0.00], [0.20, 0.00], [0.183, 0.985], [0.135, 1.258], [0.045, 1.435],
    [-0.055, 1.415], [-0.135, 1.225], [-0.185, 0.91],
  ];
  const decalMat = new THREE.MeshStandardMaterial({
    map: emblemTex, transparent: true, color: 0xf4eee2, roughness: 0.62, metalness: 0.05,
    polygonOffset: true, polygonOffsetFactor: -2, depthWrite: false,
  });
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const holder = new THREE.Group();
    holder.position.set(Math.cos(a) * 0.615, SLAB_TOP, Math.sin(a) * 0.615);
    holder.rotation.y = Math.PI / 2 - a;
    const lean = new THREE.Group(); lean.rotation.x = -0.06; holder.add(lean);

    const slabArmor = extrudePoly(clawPts, 0.125, 0.03, M.redArmor, { bevelSegments: 3 });
    lean.add(slabArmor);
    // recessed inner rib (dark) on both side edges
    for (const sx of [-1, 1]) {
      const rib = roundedBox(0.032, 1.10, 0.065, 0.012, M.redDeep, 2);
      rib.position.set(sx * 0.183, 0.60, 0.0); rib.rotation.z = sx * -0.045; lean.add(rib);
    }
    // white Soviet emblem decal on the outer face
    const decal = mesh(new THREE.PlaneGeometry(0.275, 0.82), decalMat, -0.005, 0.95, 0.0955);
    decal.castShadow = false; decal.receiveShadow = false; decal.renderOrder = 2; lean.add(decal);
    // black vent foot on outer face
    const vent = roundedBox(0.245, 0.19, 0.045, 0.016, M.steelBlack, 2);
    vent.position.set(-0.01, 0.16, 0.088); lean.add(vent);
    for (let s = -1; s <= 1; s++) {
      const slat = roundedBox(0.19, 0.022, 0.022, 0.008, M.gunmetal, 2);
      slat.position.set(-0.01, 0.16 + s * 0.052, 0.108); lean.add(slat);
    }
    const plate = roundedBox(0.095, 0.075, 0.018, 0.008, M.brass, 2);
    plate.position.set(-0.01, 0.063, 0.083); lean.add(plate);
    // shoulder cap / top clamp
    const cap = roundedBox(0.16, 0.055, 0.16, 0.022, M.redDeep, 3);
    cap.position.set(-0.015, 1.415, 0); cap.rotation.z = -0.26; lean.add(cap);
    for (const bx of [-0.10, 0.10]) {
      const bolt = hexBolt(0.022, 0.024, M.brass);
      bolt.rotation.x = Math.PI / 2; bolt.position.set(bx, 0.80, 0.092); lean.add(bolt);
    }
    g.add(holder);
  }

  // ---- dark motor drum + silver bands
  const drumY0 = SLAB_TOP, drumTop = 1.08;
  g.add(cyl(0.285, 0.30, drumTop - drumY0, M.gunmetal, 40).translateY((drumTop + drumY0) / 2));
  for (const y of [0.27, 0.52, 0.77, 0.98]) {
    g.add(cyl(0.312, 0.312, 0.035, M.silver, 44).translateY(y));
  }
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4 + Math.PI / 8;
    const rib = roundedBox(0.045, 0.80, 0.055, 0.012, M.steelDark, 2);
    rib.position.set(Math.cos(a) * 0.30, 0.60, Math.sin(a) * 0.30); rib.rotation.y = -a; g.add(rib);
  }
  // glossy black bulb on top of the drum
  const bulbMat = new THREE.MeshPhysicalMaterial({ color: 0x0b0e14, metalness: 0.45, roughness: 0.14, clearcoat: 1, clearcoatRoughness: 0.08, envMapIntensity: 1.1 });
  const bulb = mesh(new THREE.SphereGeometry(0.255, 40, 28), bulbMat, 0, 1.12, 0);
  bulb.scale.set(1, 0.94, 1); g.add(bulb);
  g.add(cyl(0.18, 0.21, 0.06, M.gunmetal, 32).translateY(1.03));
  g.add(ringY(0.25, 0.022, M.chrome, 1.05, 0, 0, 56, 8));

  // ---- four thick rubber feeder pipes (cardinal directions) curving into the drum
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const perp = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const pts = [
      dir.clone().multiplyScalar(0.58).setY(0.13),
      dir.clone().multiplyScalar(0.63).setY(0.17),
      dir.clone().multiplyScalar(0.65).setY(0.27),
      dir.clone().multiplyScalar(0.56).setY(0.335).addScaledVector(perp, 0.02),
      dir.clone().multiplyScalar(0.43).setY(0.36),
      dir.clone().multiplyScalar(0.30).setY(0.40),
    ];
    g.add(tubeAlong(pts, 0.052, M.rubber, { tubular: 28, radial: 10 }));
    // cast flange on the slab
    const flange = lathe([[0, 0], [0.092, 0], [0.1, 0.025], [0.084, 0.055], [0.062, 0.07], [0.06, 0.15], [0, 0.15]], M.steelDark, 20);
    flange.position.copy(dir).multiplyScalar(0.585).setY(SLAB_TOP); g.add(flange);
    const collar = ringY(0.07, 0.016, M.silver, SLAB_TOP + 0.075, Math.cos(a) * 0.585, Math.sin(a) * 0.585, 28, 8);
    g.add(collar);
  }

  // ---- copper feeder wires from the drum to the claws
  for (let k = 0; k < 4; k++) {
    const a = Math.PI / 4 + (k * Math.PI) / 2;
    const dir = new THREE.Vector3(Math.cos(a), 0, Math.sin(a));
    const tan = new THREE.Vector3(-Math.sin(a), 0, Math.cos(a));
    const pts = [
      dir.clone().multiplyScalar(0.28).setY(0.64).addScaledVector(tan, 0.10),
      dir.clone().multiplyScalar(0.40).setY(0.82).addScaledVector(tan, 0.16),
      dir.clone().multiplyScalar(0.50).setY(1.00).addScaledVector(tan, 0.12),
      dir.clone().multiplyScalar(0.535).setY(1.16).addScaledVector(tan, 0.05),
    ];
    g.add(tubeAlong(pts, 0.017, M.copper, { tubular: 22, radial: 6 }));
  }
  return g;
}

// ------------------------------------------------------------------ coil column + sphere
function buildCoil(M, api) {
  const g = new THREE.Group();

  // tall support stem rising from the bulb (top ≈ 1.36) up to the first ring (bottom 2.22)
  g.add(lathe([
    [0, 1.28], [0.22, 1.28], [0.26, 1.33], [0.24, 1.40], [0.18, 1.48],
    [0.16, 1.72], [0.165, 1.98], [0.22, 2.10], [0.26, 2.16], [0.27, 2.20],
    [0.27, 2.24], [0, 2.24],
  ], M.gunmetal, 44));
  g.add(ringY(0.228, 0.018, M.chrome, 1.50, 0, 0, 48, 8));
  g.add(ringY(0.176, 0.022, M.chromeDim, 1.76, 0, 0, 48, 8));
  g.add(ringY(0.172, 0.018, M.brass, 1.90, 0, 0, 48, 8));
  g.add(ringY(0.176, 0.022, M.chrome, 2.02, 0, 0, 48, 8));
  g.add(ringY(0.272, 0.022, M.chrome, 2.205, 0, 0, 56, 8));

  // tapered gunmetal core with a tapered copper helix (visible through the open ring gaps)
  g.add(lathe([
    [0, 1.34], [0.102, 1.34], [0.102, 1.65], [0.094, 2.36], [0.080, 2.92],
    [0.064, 3.46], [0.060, 3.62], [0, 3.62],
  ], M.gunmetal, 36));
  const helixPts = [];
  for (let i = 0; i <= 260; i++) {
    const t = i / 260, a = t * 9.2 * Math.PI * 2;
    const y = 1.56 + t * (3.64 - 1.56);
    const rr = 0.136 + (0.074 - 0.136) * t;      // coil radius shrinks as it climbs
    helixPts.push(new THREE.Vector3(Math.cos(a) * rr, y, Math.sin(a) * rr));
  }
  g.add(tubeAlong(helixPts, 0.022, M.copper, { tubular: 240, radial: 7 }));

  // ---- three stacked polished chrome toroids with spoked hubs
  for (let i = 0; i < RING_DEFS.length; i++) {
    const [y, R, r] = RING_DEFS[i];
    const ring = ringY(R, r, M.chrome, y, 0, 0, 88, 22);
    g.add(ring);
    // subtle dark seam on inner equator for depth
    g.add(ringY(R + r * 0.24, 0.012, M.chromeDim, y - r * 0.72, 0, 0, 80, 8));
    // hub collar (scales with each ring so the taper reads clearly)
    const hubR = R * 0.27;
    g.add(cyl(hubR, hubR, 0.08, M.gunmetal, 28).translateY(y));
    g.add(ringY(hubR * 1.03, 0.014, M.chromeDim, y + 0.04, 0, 0, 36, 8));
    // four spokes
    const inner = hubR - 0.01, outer = R - r * 0.35;
    for (let k = 0; k < 4; k++) {
      const a = (k * Math.PI) / 2 + Math.PI / 4;
      const spoke = cyl(0.016, 0.019, outer - inner, M.gunmetal, 10);
      spoke.rotation.z = Math.PI / 2;
      const mid = (inner + outer) / 2;
      spoke.position.set(Math.cos(a) * mid, y, Math.sin(a) * mid);
      spoke.rotation.y = -a;
      g.add(spoke);
      const nut = mesh(new THREE.SphereGeometry(0.03, 12, 8), M.chromeDim, Math.cos(a) * (inner + 0.02), y, Math.sin(a) * (inner + 0.02));
      g.add(nut);
    }
  }

  // ---- slim collar + neck above the tapered top ring (top ring reaches y ≈ 3.57)
  g.add(lathe([
    [0, 3.535], [0.15, 3.535], [0.185, 3.57], [0.17, 3.61], [0.11, 3.66],
    [0.074, 3.71], [0.064, 3.77], [0, 3.77],
  ], M.gunmetal, 40));
  g.add(ringY(0.16, 0.02, M.chrome, 3.585, 0, 0, 44, 8));
  const pole = cyl(0.052, 0.066, 0.28, M.chrome, 24);
  pole.position.y = 3.90; g.add(pole);
  const knob = mesh(new THREE.SphereGeometry(0.082, 24, 16), M.chrome, 0, 3.80, 0);
  g.add(knob);
  g.add(ringY(0.070, 0.018, M.brass, 3.88, 0, 0, 32, 8));
  // flared socket under the sphere
  g.add(lathe([[0, 3.93], [0.10, 3.93], [0.155, 3.965], [0.14, 4.03], [0, 4.06]], M.gunmetal, 32));

  // ---- the big plain chrome sphere (no bands / finial — matches the original)
  const sphere = mesh(new THREE.SphereGeometry(SPHERE_R, 96, 64), M.chrome);
  sphere.position.set(0, SPHERE_Y, 0);
  g.add(sphere);
  // tiny top stud
  const stud = cyl(0.016, 0.028, 0.075, M.chromeDim, 14); stud.position.y = SPHERE_Y + SPHERE_R + 0.018; g.add(stud);
  const studBall = mesh(new THREE.SphereGeometry(0.028, 16, 12), M.chrome, 0, SPHERE_Y + SPHERE_R + 0.062, 0); g.add(studBall);

  // glow halo behind the sphere + dynamic point light
  const halo = glowSprite(0x8fdcff, 1.45, 0.04);
  halo.position.set(0, SPHERE_Y, 0); halo.castShadow = false; halo.receiveShadow = false; g.add(halo);
  const arcLight = new THREE.PointLight(0x8fd8ff, 1.6, 11, 2.0);
  arcLight.position.set(0, SPHERE_Y + 0.02, 0); g.add(arcLight);
  const baseLight = new THREE.PointLight(0x6fc8ff, 0.35, 6.5, 2.0);
  baseLight.position.set(0, 2.15, 0); g.add(baseLight);

  api.sphere = sphere; api.halo = halo; api.arcLight = arcLight; api.baseLight = baseLight;
  return g;
}

// ------------------------------------------------------------------ lightning helpers
class PolyCurve extends THREE.Curve {
  constructor(points) { super(); this.points = points; }
  getPoint(t, target = new THREE.Vector3()) {
    const pts = this.points, n = pts.length - 1;
    const f = Math.min(n - 1e-5, Math.max(0, t * n));
    const i = Math.floor(f), k = f - i;
    return target.copy(pts[i]).lerp(pts[i + 1], k);
  }
}

function jaggedPoints(a, b, { depth = 4, jag = 0.22, arch = null } = {}) {
  let pts = [a.clone(), b.clone()];
  const archV = arch || new THREE.Vector3();
  for (let d = 0; d < depth; d++) {
    const next = [];
    for (let i = 0; i < pts.length - 1; i++) {
      const p0 = pts[i], p1 = pts[i + 1];
      const mid = p0.clone().add(p1).multiplyScalar(0.5);
      const seg = p1.clone().sub(p0);
      const len = seg.length();
      const rv = new THREE.Vector3(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5);
      rv.addScaledVector(seg, -rv.dot(seg) / Math.max(1e-7, seg.lengthSq()));
      if (rv.lengthSq() < 1e-7) rv.set(0, 1, 0);
      rv.normalize().multiplyScalar(jag * len * (0.5 + Math.random() * 0.75));
      const tt = (i + 0.5) / (pts.length - 1);
      mid.add(rv);
      // add the upward arch only once (first subdivision) so it doesn't accumulate per level
      if (d === 0) mid.addScaledVector(archV, Math.sin(Math.PI * tt) * len * 0.32);
      next.push(p0, mid);
    }
    next.push(pts[pts.length - 1]);
    pts = next;
  }
  return pts;
}

const CORE_MAT = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(1.55, 2.45, 3.5), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });
const GLOW_MAT = () => new THREE.MeshBasicMaterial({ color: new THREE.Color(0.15, 0.46, 1.45), transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false });

export function buildTeslaCoil(M, { bursts, onTargetHit } = {}) {
  const group = new THREE.Group();
  const api = {
    group, firing: false, fireT: 0, charge: 0, fireAmt: 0, bolts: [], idleTimer: 0.4,
    strikeTimer: 0, arcBoost: 0, onTargetHit, height: H, sphereY: SPHERE_Y, sphereR: SPHERE_R,
  };
  const emblemTex = makeEmblemTexture();
  const base = buildBase(M, emblemTex);
  const coil = buildCoil(M, api);
  group.add(base, coil);
  shadow(group, true, true);
  [api.halo].forEach((o) => { o.castShadow = false; o.receiveShadow = false; });

  const fx = new THREE.Group(); group.add(fx); api.fx = fx;

  const sphereC = new THREE.Vector3(0, SPHERE_Y, 0);
  const toLocal = (world) => new THREE.Vector3(world.x - group.position.x, world.y, world.z - group.position.z);
  api.targetLocal = LAYOUT.TESLA_TARGETS.map(toLocal);
  api.groundLocal = LAYOUT.TESLA_GROUND.map(toLocal);
  api.sphereC = sphereC;

  const addBolt = (a, b, opt = {}) => {
    const {
      depth = 4, jag = 0.21, coreR = 0.016, glowR = 0.058, life = 0.15, arch = null,
      opacity = 1, endSprite = true, spriteSize = 0.5, branches = 0,
    } = opt;
    const pts = jaggedPoints(a, b, { depth, jag, arch });
    const curve = new PolyCurve(pts);
    const segs = pts.length * 2;
    const coreGeo = new THREE.TubeGeometry(curve, segs, coreR, 5, false);
    const glowGeo = new THREE.TubeGeometry(curve, segs, glowR, 6, false);
    const cm = CORE_MAT(); const gm = GLOW_MAT();
    cm.opacity = 0.95 * opacity; gm.opacity = 0.34 * opacity;
    const core = new THREE.Mesh(coreGeo, cm); core.renderOrder = 18; core.frustumCulled = false;
    const glow = new THREE.Mesh(glowGeo, gm); glow.renderOrder = 17; glow.frustumCulled = false;
    fx.add(core, glow);
    const entry = { core, glow, life, maxLife: life, mats: [cm, gm], baseCore: 0.95 * opacity, baseGlow: 0.34 * opacity, extras: [] };
    if (endSprite) {
      const sp = glowSprite(0x9fe4ff, spriteSize, 0.82 * opacity);
      sp.position.copy(b); fx.add(sp);
      entry.sprite = sp; entry.spriteBase = spriteSize; entry.spriteOpacity = 0.82 * opacity;
    }
    for (let i = 0; i < branches; i++) {
      const k = Math.max(2, Math.min(pts.length - 3, 4 + ((Math.random() * (pts.length - 8)) | 0)));
      const p0 = pts[k];
      const p1 = b.clone().add(new THREE.Vector3(
        (p0.x - b.x) * 0.35 + (Math.random() - 0.5) * 0.9,
        (p0.y - b.y) * 0.35 + (Math.random() - 0.35) * 0.8,
        (p0.z - b.z) * 0.35 + (Math.random() - 0.5) * 0.9,
      ));
      const bp = jaggedPoints(p0, p1, { depth: 3, jag: jag * 1.15 });
      const bc = new PolyCurve(bp);
      const bcm = CORE_MAT(); bcm.opacity = 0.68 * opacity;
      const bgm = GLOW_MAT(); bgm.opacity = 0.22 * opacity;
      const bcMesh = new THREE.Mesh(new THREE.TubeGeometry(bc, bp.length * 2, coreR * 0.58, 4, false), bcm);
      const bgMesh = new THREE.Mesh(new THREE.TubeGeometry(bc, bp.length * 2, glowR * 0.6, 5, false), bgm);
      bcMesh.renderOrder = 18; bgMesh.renderOrder = 17; bcMesh.frustumCulled = false; bgMesh.frustumCulled = false;
      fx.add(bcMesh, bgMesh);
      entry.extras.push({ core: bcMesh, glow: bgMesh });
    }
    api.bolts.push(entry);
    return entry;
  };

  const sparkAt = (localPos, strength = 1) => {
    if (!bursts) return;
    bursts.spawn({
      position: localPos.clone().add(group.position),
      count: Math.round(12 * strength), colors: [0xd7f6ff, 0x8fe0ff, 0xffffff, 0x66c8ff],
      speed: [0.45 * strength, 2.2 * strength], size: [0.024, 0.075], life: [0.28, 0.8], gravity: -2.4, drag: 1.8, radius: 0.07, upBias: 0.35,
    });
  };

  // idle / charge micro arcs
  const spawnIdleArc = (strong = 0) => {
    const mode = Math.random();
    if (mode < 0.5) {
      // sphere rim -> top ring
      const ang = Math.random() * Math.PI * 2;
      const a0 = new THREE.Vector3(Math.cos(ang) * SPHERE_R * 0.86, SPHERE_Y - 0.04 + (Math.random() - 0.3) * 0.5, Math.sin(ang) * SPHERE_R * 0.86);
      const a1 = new THREE.Vector3(Math.cos(ang + 0.55) * (RING_OUTER[2].R + 0.02), RING_OUTER[2].y + 0.05, Math.sin(ang + 0.55) * (RING_OUTER[2].R + 0.02));
      addBolt(a0, a1, { depth: 3, jag: 0.23, coreR: 0.009, glowR: 0.034, life: 0.11 + Math.random() * 0.07, endSprite: true, spriteSize: 0.26, opacity: 0.85, arch: new THREE.Vector3(0, 0.22, 0) });
    } else if (mode < 0.8) {
      // surface crackle around the sphere
      const a0 = Math.random() * Math.PI * 2, a1 = a0 + (Math.random() - 0.5) * 1.3;
      const p0 = new THREE.Vector3(Math.cos(a0) * SPHERE_R, SPHERE_Y + (Math.random() - 0.5) * 0.45, Math.sin(a0) * SPHERE_R);
      const p1 = new THREE.Vector3(Math.cos(a1) * SPHERE_R, SPHERE_Y + (Math.random() - 0.5) * 0.45, Math.sin(a1) * SPHERE_R);
      addBolt(p0, p1, { depth: 3, jag: 0.3, coreR: 0.008, glowR: 0.03, life: 0.09 + Math.random() * 0.05, endSprite: false, opacity: 0.8 });
    } else {
      // between ring 1 and ring 2
      const ang = Math.random() * Math.PI * 2;
      const p0 = new THREE.Vector3(Math.cos(ang) * (RING_OUTER[0].R - 0.02), RING_OUTER[0].y, Math.sin(ang) * (RING_OUTER[0].R - 0.02));
      const p1 = new THREE.Vector3(Math.cos(ang + 0.75) * (RING_OUTER[1].R - 0.02), RING_OUTER[1].y, Math.sin(ang + 0.75) * (RING_OUTER[1].R - 0.02));
      addBolt(p0, p1, { depth: 3, jag: 0.26, coreR: 0.008, glowR: 0.03, life: 0.1 + Math.random() * 0.06, endSprite: false, opacity: 0.75 });
    }
    api.arcBoost = Math.max(api.arcBoost, 1.2 + strong * 3.2);
  };

  let strikeIndex = 0;
  const strikeTarget = (idx) => {
    const targets = api.targetLocal, ground = api.groundLocal;
    let end, isGround = false, worldHit = null, propIdx = -1;
    if (idx === 0 || idx === 1) {
      end = targets[idx].clone(); worldHit = LAYOUT.TESLA_TARGETS[idx]; propIdx = idx;
    } else {
      const gi = (idx - 2) % ground.length;
      end = ground[gi].clone(); isGround = true; worldHit = LAYOUT.TESLA_GROUND[gi];
    }
    end.x += (Math.random() - 0.5) * 0.10; end.z += (Math.random() - 0.5) * 0.10;
    if (!isGround) end.y += (Math.random() - 0.5) * 0.06;
    const dir = end.clone().sub(sphereC); dir.normalize();
    const side = new THREE.Vector3(-dir.z, 0, dir.x).multiplyScalar((Math.random() - 0.5) * 0.34);
    const start = sphereC.clone().addScaledVector(dir, SPHERE_R * 0.9).add(side).add(new THREE.Vector3(0, 0.10 + Math.random() * 0.16, 0));
    const arch = new THREE.Vector3(0, 0.20, 0);
    // main jagged arc
    addBolt(start, end, { depth: 4, jag: 0.19, coreR: 0.018, glowR: 0.068, life: 0.15 + Math.random() * 0.08, arch, branches: 2, endSprite: true, spriteSize: 0.72, opacity: 1.0 });
    // thin companion arc
    const end2 = end.clone().add(new THREE.Vector3((Math.random() - 0.5) * 0.22, isGround ? 0.02 : 0, (Math.random() - 0.5) * 0.22));
    const start2 = sphereC.clone().addScaledVector(dir, SPHERE_R * 0.92).add(new THREE.Vector3((Math.random() - 0.5) * 0.3, 0.16, (Math.random() - 0.5) * 0.3));
    addBolt(start2, end2, { depth: 3, jag: 0.25, coreR: 0.010, glowR: 0.042, life: 0.11 + Math.random() * 0.06, arch, endSprite: false, opacity: 0.72 });
    // arcs jumping between the rings while firing
    const ang = Math.random() * Math.PI * 2;
    const rA = RING_OUTER[(Math.random() * 2) | 0], rB = RING_OUTER[2];
    addBolt(
      new THREE.Vector3(Math.cos(ang) * (rA.R - 0.02), rA.y + 0.03, Math.sin(ang) * (rA.R - 0.02)),
      new THREE.Vector3(Math.cos(ang + 1.25) * (rB.R - 0.02), rB.y + 0.02, Math.sin(ang + 1.25) * (rB.R - 0.02)),
      { depth: 3, jag: 0.26, coreR: 0.010, glowR: 0.04, life: 0.11 + Math.random() * 0.07, endSprite: false, opacity: 0.72 }
    );
    api.arcBoost = 8.5;
    sparkAt(end, isGround ? 0.8 : 1.15);
    if (!isGround) sparkAt(end.clone().add(new THREE.Vector3(0, 0.06, 0)), 0.5);
    sparkAt(start, 0.45);
    if (api.onTargetHit) api.onTargetHit(isGround ? -1 : propIdx, new THREE.Vector3(worldHit.x, worldHit.y, worldHit.z));
  };

  api.fire = () => {
    if (api.firing) return false;
    api.firing = true; api.fireT = 0; api.strikeTimer = 0.24; api.strikeIndex = 0;
    for (let i = 0; i < 3; i++) spawnIdleArc(1.4);
    return true;
  };

  api.update = (t, dt) => {
    let charge = 0, fire = 0;
    if (api.firing) {
      api.fireT += dt;
      const T = api.fireT;
      if (T < 0.25) charge = T / 0.25;
      else if (T < 1.95) { charge = 0; fire = 1; }
      else if (T < 2.95) { fire = Math.max(0, 1 - (T - 1.95) / 1.0); charge = 0; }
      else { api.firing = false; api.fireT = 0; fire = 0; }
      api.charge = charge; api.fireAmt = fire;
      if (T >= 0.22 && T < 1.95) {
        api.strikeTimer -= dt;
        if (api.strikeTimer <= 0) {
          const seq = [0, 1, 2, 0, 3, 4, 1, 2, 0, 4, 3, 1];
          strikeTarget(seq[api.strikeIndex % seq.length]);
          // every third volley forks a second arc to another target for a denser chain-lightning look
          if (api.strikeIndex % 3 === 0) strikeTarget(seq[(api.strikeIndex + 5) % seq.length]);
          api.strikeIndex++;
          api.strikeTimer = 0.088 + Math.random() * 0.04;
        }
      }
    } else {
      api.charge *= Math.max(0, 1 - dt * 4);
      api.fireAmt *= Math.max(0, 1 - dt * 4);
      api.idleTimer -= dt;
      if (api.idleTimer <= 0) {
        spawnIdleArc(0);
        api.idleTimer = 0.42 + Math.random() * 0.7;
      }
    }
    charge = api.charge; fire = api.fireAmt;

    // bolt lifetimes
    for (let i = api.bolts.length - 1; i >= 0; i--) {
      const bE = api.bolts[i];
      bE.life -= dt;
      const k = Math.max(0, bE.life / bE.maxLife);
      if (bE.life <= 0) {
        fx.remove(bE.core, bE.glow);
        if (bE.sprite) fx.remove(bE.sprite);
        for (const ex of bE.extras) fx.remove(ex.core, ex.glow);
        bE.core.geometry.dispose(); bE.glow.geometry.dispose();
        bE.mats.forEach((m) => m.dispose());
        for (const ex of bE.extras) { ex.core.geometry.dispose(); ex.core.material.dispose(); ex.glow.geometry.dispose(); ex.glow.material.dispose(); }
        if (bE.sprite) bE.sprite.material.dispose();
        api.bolts.splice(i, 1);
        continue;
      }
      const flick = 0.62 + 0.38 * Math.sin(t * 67 + i * 1.7);
      bE.mats[0].opacity = bE.baseCore * Math.pow(k, 0.45) * flick;
      bE.mats[1].opacity = bE.baseGlow * Math.pow(k, 0.6) * (0.72 + 0.28 * flick);
      if (bE.extras.length) {
        bE.extras[0].core.material.opacity = 0.68 * Math.pow(k, 0.5) * flick;
        bE.extras[0].glow.material.opacity = 0.22 * Math.pow(k, 0.6) * flick;
      }
      if (bE.sprite) {
        bE.sprite.material.opacity = bE.spriteOpacity * Math.pow(k, 0.7) * (0.78 + 0.22 * flick);
        bE.sprite.scale.setScalar(bE.spriteBase * (0.65 + 0.5 * k));
      }
    }

    // lights & halo (kept finite and subtle so bloom doesn't white-out)
    api.arcBoost = Math.max(0, api.arcBoost - dt * (api.arcBoost * 7 + 2.2));
    const pulse = 0.5 + 0.5 * Math.sin(t * 2.1);
    api.arcLight.intensity = 1.15 + pulse * 0.5 + api.arcBoost * 0.42 + fire * 3.4 + charge * 2.2;
    api.baseLight.intensity = 0.25 + pulse * 0.12 + charge * 1.8 + fire * 1.6;
    api.halo.material.opacity = 0.03 + pulse * 0.018 + charge * 0.12 + fire * 0.16;
    api.halo.scale.setScalar(1.12 + charge * 0.5 + fire * 0.55 + pulse * 0.05);
  };

  api.getSphereWorld = (v = new THREE.Vector3()) => v.copy(sphereC).add(group.position);
  api.ringOuter = RING_OUTER;
  return api;
}
