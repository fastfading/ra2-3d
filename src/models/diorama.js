// Dusk military diorama base: wet concrete pad on a gunmetal display slab,
// stencilled plaques, glowing tower pads, sandbags, crates, cables, target
// dummies (used by Tesla lightning), a small Allied capacitor and waving flags.
import * as THREE from 'three';
import {
  mesh, roundedBox, box, cyl, hexBolt, torus, ringY, lathe, tubeAlong, glowSprite, shadow,
} from './helpers.js';
import { LAYOUT } from '../layout.js';

function canvasTex(w, h, draw, srgb = true) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const ctx = c.getContext('2d'); draw(ctx, w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace; t.anisotropy = 8;
  return t;
}

function makeTargetTexture() {
  return canvasTex(256, 256, (ctx, w, h) => {
    ctx.fillStyle = '#1b2129'; ctx.fillRect(0, 0, w, h);
    // weathered metal
    const r = (() => { let s = 91; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
    for (let i = 0; i < 500; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.02 + r() * 0.05})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 14, 1 + r() * 2);
    }
    const rings = [[104, '#e9e3d2'], [86, '#c21f24'], [62, '#e9e3d2'], [42, '#c21f24'], [18, '#15191f']];
    for (const [rad, col] of rings) {
      ctx.beginPath(); ctx.arc(w / 2, h / 2, rad, 0, Math.PI * 2); ctx.fillStyle = col; ctx.fill();
    }
    // crosshair ticks
    ctx.strokeStyle = 'rgba(20,22,26,0.8)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(w / 2, 14); ctx.lineTo(w / 2, 46); ctx.moveTo(w / 2, h - 14); ctx.lineTo(w / 2, h - 46);
    ctx.moveTo(14, h / 2); ctx.lineTo(46, h / 2); ctx.moveTo(w - 14, h / 2); ctx.lineTo(w - 46, h / 2); ctx.stroke();
    ctx.strokeStyle = '#3b4754'; ctx.lineWidth = 10; ctx.strokeRect(5, 5, w - 10, h - 10);
  });
}

function makeFlag(w, h, mat, poleX, poleTopY, poleZ, faceSign = 1) {
  // plane hinged at x=0, waving toward +X
  const geo = new THREE.PlaneGeometry(w, h, 18, 10);
  geo.translate(w / 2, -h / 2, 0);
  const m = new THREE.Mesh(geo, mat);
  m.position.set(poleX + 0.04 * faceSign, poleTopY, poleZ);
  m.rotation.y = faceSign > 0 ? 0 : Math.PI;
  m.scale.x = Math.abs(1);
  m.castShadow = true;
  const base = geo.attributes.position.array.slice();
  return { mesh: m, base, w, h, phase: Math.random() * 4 };
}

export function buildDiorama(M) {
  const group = new THREE.Group();
  const api = { group, targets: [], flags: [], t: 0 };

  // ---------------- platform slab & concrete deck
  const slab = roundedBox(8.4, 0.34, 4.8, 0.12, M.slabFrame, 5);
  slab.position.y = -0.17; group.add(slab);
  const skirt = roundedBox(8.52, 0.10, 4.92, 0.045, M.blackTrim, 3);
  skirt.position.y = -0.385; group.add(skirt);
  const deck = roundedBox(8.02, 0.075, 4.42, 0.045, M.concreteTop, 4);
  deck.position.y = 0.022; group.add(deck);
  // rounded frame rails
  for (const z of [-2.36, 2.36]) {
    const rail = roundedBox(8.26, 0.07, 0.11, 0.03, M.gunmetal, 3);
    rail.position.set(0, -0.02, z); group.add(rail);
  }
  for (const x of [-4.12, 4.12]) {
    const rail = roundedBox(0.11, 0.07, 4.7, 0.03, M.gunmetal, 3);
    rail.position.set(x, -0.02, 0); group.add(rail);
  }
  // front hazard strip
  const hzMat = M.hazard.clone();
  hzMat.map = M.hazard.map.clone(); hzMat.map.repeat.set(13, 1); hzMat.map.needsUpdate = true;
  const hz = mesh(new THREE.BoxGeometry(7.55, 0.065, 0.02), hzMat, 0, -0.115, 2.412);
  group.add(hz);
  // brass corner caps
  for (const x of [-4.13, 4.13]) for (const z of [-2.36, 2.36]) {
    const cap = roundedBox(0.16, 0.07, 0.16, 0.025, M.brass, 2);
    cap.position.set(x, 0.002, z); group.add(cap);
    const b = hexBolt(0.028, 0.025, M.brass); b.position.set(x, 0.04, z); group.add(b);
  }

  // ---------------- circular tower pads
  const padMat = M.concreteDark;
  const PAD_R = 1.07;
  group.add(mesh(new THREE.CylinderGeometry(PAD_R, PAD_R + 0.045, 0.05, 56), M.steelDark, LAYOUT.TESLA.x, 0.085, LAYOUT.TESLA.z));
  group.add(ringY(PAD_R - 0.035, 0.024, M.redArmor, 0.112, LAYOUT.TESLA.x, LAYOUT.TESLA.z, 80, 10));
  group.add(ringY(PAD_R + 0.065, 0.014, M.brass, 0.066, LAYOUT.TESLA.x, LAYOUT.TESLA.z, 80, 8));
  group.add(mesh(new THREE.CylinderGeometry(PAD_R, PAD_R + 0.045, 0.05, 56), M.steelDark, LAYOUT.PRISM.x, 0.085, LAYOUT.PRISM.z));
  group.add(ringY(PAD_R - 0.035, 0.024, M.blueTrim, 0.112, LAYOUT.PRISM.x, LAYOUT.PRISM.z, 80, 10));
  group.add(ringY(PAD_R - 0.005, 0.010, M.glassCyanDim, 0.105, LAYOUT.PRISM.x, LAYOUT.PRISM.z, 80, 8));
  // radial hazard ticks around pads
  const tickGeo = new THREE.BoxGeometry(0.16, 0.012, 0.055);
  for (let k = 0; k < 12; k++) {
    for (const [cx, cz, mat] of [[LAYOUT.TESLA.x, LAYOUT.TESLA.z, hzMat], [LAYOUT.PRISM.x, LAYOUT.PRISM.z, hzMat]]) {
      const a = (k / 12) * Math.PI * 2 + 0.13;
      const t = mesh(tickGeo, mat);
      t.position.set(cx + Math.cos(a) * 1.22, 0.064, cz + Math.sin(a) * 1.22);
      t.rotation.y = -a; group.add(t);
    }
  }

  // ---------------- front plaques
  const addPlaque = (x, mat) => {
    const g = new THREE.Group();
    const plate = mesh(new THREE.BoxGeometry(1.34, 0.42, 0.035), mat, 0, -0.165, 2.415);
    g.add(plate);
    for (const dx of [-0.63, 0.63]) for (const dy of [-0.17, 0.17]) {
      const b = hexBolt(0.024, 0.022, M.brass); b.rotation.x = Math.PI / 2;
      b.position.set(x + dx, -0.165 + dy, 2.44); g.add(b);
    }
    group.add(g);
  };
  addPlaque(-2.48, M.plaque);
  addPlaque(2.48, M.plaquePrism);

  // ---------------- puddles on the pad
  const puddleMat = M.puddle;
  const puddleDefs = [[0.05, 1.55, 0.62, 0.34, 0.4], [-0.95, 1.25, 0.46, 0.25, 2.1], [1.15, 1.62, 0.5, 0.28, 1.2], [-0.35, -1.72, 0.58, 0.26, 2.8], [1.45, -1.55, 0.42, 0.22, 0.7]];
  for (const [x, z, sx, sz, rot] of puddleDefs) {
    const geo = new THREE.CircleGeometry(1, 28);
    const p = mesh(geo, puddleMat, x, 0.063, z);
    p.rotation.x = -Math.PI / 2; p.rotation.z = rot; p.scale.set(sx, sz, 1);
    p.receiveShadow = true; p.castShadow = false;
    group.add(p);
  }

  // ---------------- target dummies (Tesla lightning targets)
  const targetTex = makeTargetTexture();
  const targetMat = new THREE.MeshStandardMaterial({ map: targetTex, roughness: 0.55, metalness: 0.35, emissive: 0x000000, emissiveIntensity: 0 });
  LAYOUT.TESLA_TARGETS.forEach((tp, idx) => {
    const g = new THREE.Group();
    g.position.set(tp.x, 0.058, tp.z);
    g.rotation.y = idx === 0 ? 0.28 : -0.32;
    const base = roundedBox(0.42, 0.055, 0.42, 0.02, M.steelDark, 3); base.position.y = 0.028; g.add(base);
    const pole = cyl(0.034, 0.045, 0.58, M.gunmetal, 14); pole.position.y = 0.33; g.add(pole);
    const brace = roundedBox(0.22, 0.04, 0.07, 0.015, M.steelDark, 2); brace.position.y = 0.10; g.add(brace);
    const boardY = tp.y - 0.058;
    const board = roundedBox(0.48, 0.46, 0.065, 0.03, M.steelDark, 4); board.position.y = boardY; g.add(board);
    const face = mesh(new THREE.PlaneGeometry(0.44, 0.43), targetMat.clone(), 0, boardY, 0.038);
    g.add(face);
    const frameT = roundedBox(0.52, 0.045, 0.085, 0.018, M.gunmetal, 3); frameT.position.y = boardY + 0.235; g.add(frameT);
    const frameB = roundedBox(0.52, 0.045, 0.085, 0.018, M.gunmetal, 3); frameB.position.y = boardY - 0.235; g.add(frameB);
    // danger lamps on top corners
    const lampMat = M.targetRedGlow.clone();
    const lamps = [];
    for (const dx of [-0.23, 0.23]) {
      const l = mesh(new THREE.SphereGeometry(0.035, 16, 10), lampMat, dx, boardY + 0.29, 0.02);
      l.castShadow = false; g.add(l); lamps.push(l);
    }
    const flash = glowSprite(0x9fe6ff, 0.9, 0.0); flash.position.set(0, boardY, 0.12); g.add(flash);
    group.add(g);
    api.targets.push({ group: g, face, board, lampMat, flash, homeRot: g.rotation.y, flashT: 0, shakeT: 0, idx });
  });

  // ---------------- sandbag wall behind Tesla (left edge)
  const bagDefs = [
    [-3.99, 0.16, -0.98, 0.12], [-3.96, 0.16, -0.56, -0.08], [-3.99, 0.16, -0.14, 0.07], [-3.97, 0.16, 0.26, -0.05],
    [-3.98, 0.31, -0.78, -0.06], [-3.97, 0.31, -0.35, 0.09], [-3.99, 0.31, 0.07, -0.04],
    [-3.98, 0.455, -0.57, 0.05], [-3.98, 0.455, -0.16, -0.07],
  ];
  for (const [x, y, z, ry] of bagDefs) {
    const bag = roundedBox(0.36, 0.165, 0.44, 0.08, Math.random() > 0.5 ? M.sandbag : M.sandbagDark, 4);
    bag.position.set(x + 0.058, y, z); bag.rotation.y = Math.PI / 2 + ry; bag.rotation.z = (Math.random() - 0.5) * 0.12;
    group.add(bag);
  }

  // ---------------- oil drum left, crates etc.
  const drum = lathe([[0, 0], [0.22, 0], [0.235, 0.03], [0.235, 0.26], [0.25, 0.28], [0.235, 0.30], [0.235, 0.56], [0.25, 0.58], [0.235, 0.60], [0.20, 0.62], [0, 0.62]], M.redDeep, 28);
  drum.position.set(-3.86, 0.06, 0.66); group.add(drum);
  for (const y of [0.15, 0.49]) { const r = torus(0.242, 0.014, M.steelDark, 32, 8); r.rotation.x = Math.PI / 2; r.position.set(-3.86, 0.06 + y, 0.66); group.add(r); }
  const drumCap = cyl(0.06, 0.065, 0.025, M.brass, 14); drumCap.position.set(-3.83, 0.69, 0.62); group.add(drumCap);

  // crates behind Tesla / near center-left
  const crate1 = roundedBox(0.48, 0.34, 0.40, 0.03, M.oliveCrate, 3); crate1.position.set(-0.92, 0.06 + 0.17, -1.55); crate1.rotation.y = 0.28; group.add(crate1);
  for (const dx of [-0.14, 0.14]) {
    const strap = roundedBox(0.045, 0.35, 0.415, 0.012, M.steelDark, 2);
    strap.position.set(-0.92 + dx * Math.cos(0.28), 0.06 + 0.17, -1.55 - dx * Math.sin(0.28)); strap.rotation.y = 0.28; group.add(strap);
  }
  const crate2 = roundedBox(0.34, 0.25, 0.30, 0.025, M.oliveCrate, 3); crate2.position.set(-0.98, 0.06 + 0.34 + 0.125, -1.56); crate2.rotation.y = -0.15; group.add(crate2);
  // tool case near Prism
  const case1 = roundedBox(0.52, 0.22, 0.34, 0.035, M.blueArmor, 3); case1.position.set(0.92, 0.06 + 0.11, -1.55); case1.rotation.y = -0.3; group.add(case1);
  const caseBar = roundedBox(0.54, 0.03, 0.055, 0.012, M.glassCyanDim, 2); caseBar.position.set(0.92, 0.06 + 0.225, -1.55); caseBar.rotation.y = -0.3; group.add(caseBar);
  for (const dx of [-0.2, 0.2]) { const latch = roundedBox(0.05, 0.06, 0.05, 0.015, M.silverBright, 2); latch.position.set(0.92 + dx * Math.cos(-0.3), 0.06 + 0.2, -1.55 - dx * Math.sin(-0.3) + 0.18); latch.rotation.y = -0.3; group.add(latch); }

  // ---------------- Allied capacitor pylon beside Prism (right-back)
  const capG = new THREE.Group();
  const capX = 3.92, capZ = -1.52;
  capG.position.set(capX, 0.06, capZ); capG.rotation.y = 0.25;
  const cbase = roundedBox(0.52, 0.16, 0.46, 0.045, M.blueArmor, 4); cbase.position.y = 0.08; capG.add(cbase);
  const cbody = roundedBox(0.36, 0.56, 0.32, 0.055, M.blueDeep, 4); cbody.position.y = 0.44; capG.add(cbody);
  const cglass = cyl(0.075, 0.075, 0.50, M.glassCyan, 18); cglass.position.y = 0.45; capG.add(cglass);
  for (const y of [0.24, 0.66]) { const r = roundedBox(0.42, 0.055, 0.38, 0.02, M.silverBright, 3); r.position.y = y; capG.add(r); }
  for (const dx of [-0.13, 0.13]) { const ins = lathe([[0, 0], [0.05, 0], [0.075, 0.03], [0.05, 0.06], [0.085, 0.09], [0.05, 0.12], [0.07, 0.15], [0.045, 0.18], [0, 0.18]], M.porcelain, 20); ins.position.set(dx, 0.74, 0); capG.add(ins); const b = mesh(new THREE.SphereGeometry(0.035, 14, 10), M.brass, dx, 0.94, 0); capG.add(b); }
  const cHalo = glowSprite(0x6fdcff, 0.55, 0.55); cHalo.position.set(0, 0.5, 0); capG.add(cHalo);
  capG.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
  group.add(capG);
  // cables from capacitor to Prism pad + from Tesla pad to a junction box
  const cableA = tubeAlong([
    new THREE.Vector3(capX - 0.1, 0.12, capZ + 0.16), new THREE.Vector3(3.75, 0.085, -1.1),
    new THREE.Vector3(3.62, 0.08, -0.68), new THREE.Vector3(3.42, 0.075, -0.48),
  ], 0.035, M.rubber, { tubular: 30, radial: 8 });
  group.add(cableA);
  const cableB = tubeAlong([
    new THREE.Vector3(-3.7, 0.08, -0.25), new THREE.Vector3(-3.2, 0.08, -1.72), new THREE.Vector3(-1.7, 0.08, -1.72), new THREE.Vector3(-1.15, 0.08, -1.62),
  ], 0.035, M.rubber, { tubular: 34, radial: 8 });
  group.add(cableB);
  const jbox = roundedBox(0.34, 0.18, 0.28, 0.035, M.gunmetal, 3); jbox.position.set(-1.05, 0.15, -1.6); group.add(jbox);
  const jglow = roundedBox(0.22, 0.035, 0.03, 0.01, M.targetRedGlow, 2); jglow.position.set(-1.05, 0.17, -1.455); group.add(jglow);

  // ---------------- flood lamps (tripod + spot light)
  const lampDefs = [
    { at: [-3.52, 0.06, 1.72], target: [LAYOUT.TESLA.x, 1.8, LAYOUT.TESLA.z], color: 0xffb460, intensity: 5.5 },
    { at: [3.55, 0.06, 1.62], target: [LAYOUT.PRISM.x, 2.55, LAYOUT.PRISM.z], color: 0x86d8ff, intensity: 6.5 },
  ];
  for (const ld of lampDefs) {
    const lg = new THREE.Group(); lg.position.set(...ld.at);
    for (let k = 0; k < 3; k++) {
      const a = (k / 3) * Math.PI * 2;
      const leg = cyl(0.014, 0.018, 0.62, M.steelDark, 8);
      leg.position.set(Math.cos(a) * 0.12, 0.29, Math.sin(a) * 0.12);
      leg.rotation.z = Math.cos(a) * 0.34; leg.rotation.x = -Math.sin(a) * 0.34;
      lg.add(leg);
    }
    const mast = cyl(0.02, 0.024, 0.72, M.gunmetal, 10); mast.position.y = 0.62; lg.add(mast);
    const head = roundedBox(0.26, 0.22, 0.16, 0.035, M.steelDark, 3); head.position.y = 1.02; lg.add(head);
    const lens = roundedBox(0.20, 0.16, 0.025, 0.02, new THREE.MeshStandardMaterial({ color: ld.color, emissive: ld.color, emissiveIntensity: 1.5, roughness: 0.3 }), 2);
    lens.position.set(0, 1.02, 0.09); lg.add(lens);
    lg.lookAt(new THREE.Vector3(ld.target[0], ld.target[1], ld.target[2]).sub(new THREE.Vector3(...ld.at)).add(lg.position));
    // aim only in heading (lookAt tilts tripod; instead orient spot light separately)
    lg.rotation.set(0, 0, 0);
    const dir = new THREE.Vector3(ld.target[0] - ld.at[0], ld.target[1] - ld.at[1], ld.target[2] - ld.at[2]);
    const yaw = Math.atan2(dir.x, dir.z);
    lg.rotation.y = yaw;
    lg.traverse((o) => { if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; } });
    group.add(lg);
    const sp = new THREE.SpotLight(ld.color, ld.intensity, 8, 0.42, 0.75, 1.8);
    sp.position.set(ld.at[0], ld.at[1] + 1.0, ld.at[2]);
    sp.target.position.set(...ld.target);
    group.add(sp, sp.target);
    api['spot_' + (ld.color === 0xffb460 ? 'tesla' : 'prism')] = sp;
  }

  // ---------------- Soviet + Allied flags at rear corners
  const makeFlagMat = (tex) => new THREE.MeshStandardMaterial({ map: tex, emissiveMap: tex, emissive: 0xffffff, emissiveIntensity: 0.28, roughness: 0.86, metalness: 0.02, side: THREE.DoubleSide });
  for (const [x, tex, sign, z] of [[-3.55, M.flagSoviet.map, 1, -2.1], [3.55, M.flagAllied.map, 1, -2.1]]) {
    const pg = new THREE.Group();
    const base = lathe([[0, 0], [0.11, 0], [0.12, 0.04], [0.07, 0.08], [0.05, 0.12], [0, 0.12]], M.steelDark, 20); base.position.set(x, 0.06, z); pg.add(base);
    const pole = cyl(0.022, 0.028, 1.92, M.gunmetal, 12); pole.position.set(x, 0.06 + 0.96 + 0.08, z); pg.add(pole);
    const ball = mesh(new THREE.SphereGeometry(0.055, 18, 12), M.brass, x, 2.08, z); pg.add(ball);
    pg.add(cyl(0.035, 0.035, 0.045, M.brass, 16).translateX(x).translateY(2.03).translateZ(z));
    group.add(pg);
    const flag = makeFlag(0.95, 0.58, makeFlagMat(tex), x, 2.02, z, sign);
    group.add(flag.mesh); api.flags.push(flag);
  }

  // ---------------- scattered rocks / debris
  const rockGeo = new THREE.DodecahedronGeometry(1, 0);
  const rockMat = new THREE.MeshStandardMaterial({ color: 0x57524d, roughness: 0.95, metalness: 0.05, flatShading: true });
  const rnd = (() => { let s = 4411; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const rockDefs = [[-4.0, -1.85, 0.08], [-3.55, -1.95, 0.06], [3.98, 1.55, 0.07], [3.62, 1.88, 0.05], [0.05, -2.05, 0.075], [-0.55, -1.98, 0.05], [1.62, 1.92, 0.06], [-1.74, 1.88, 0.055], [3.95, 0.66, 0.06], [-3.94, 0.86, 0.05]];
  for (const [x, z, s] of rockDefs) {
    const rock = mesh(rockGeo, rockMat, x, 0.06 + s * 0.5, z);
    rock.scale.set(s * (0.8 + rnd() * 0.5), s * (0.6 + rnd() * 0.4), s * (0.8 + rnd() * 0.5));
    rock.rotation.set(rnd() * 3, rnd() * 3, rnd() * 3);
    group.add(rock);
  }

  // ---------------- API
  api.onTargetHit = (idx) => {
    if (idx < 0 || !api.targets[idx]) return;
    const tg = api.targets[idx];
    tg.flashT = 1; tg.shakeT = 1;
  };
  api.update = (t, dt) => {
    api.t = t;
    // flags
    for (const f of api.flags) {
      const pos = f.mesh.geometry.attributes.position;
      const arr = pos.array, base = f.base, w = f.w, h = f.h;
      for (let i = 0; i < pos.count; i++) {
        const x = base[i * 3], y = base[i * 3 + 1];
        const k = x / w;
        const wave = Math.sin(x * 6.2 - t * 4.6 + f.phase + y * 3.0) * 0.085 * Math.pow(k, 1.15)
          + Math.sin(x * 11.5 - t * 7.2 + f.phase * 2) * 0.026 * k;
        arr[i * 3 + 2] = wave;
      }
      pos.needsUpdate = true;
      f.mesh.geometry.computeVertexNormals();
    }
    // target dummy feedback
    for (const tg of api.targets) {
      tg.flashT = Math.max(0, tg.flashT - dt * 2.4);
      tg.shakeT = Math.max(0, tg.shakeT - dt * 5.5);
      const fl = tg.flashT;
      tg.flash.material.opacity = fl * 0.95;
      tg.flash.scale.setScalar(0.7 + fl * 1.1 + Math.sin(t * 60) * 0.08 * fl);
      tg.lampMat.emissiveIntensity = 1.4 + Math.sin(t * 5 + tg.idx * 2) * 0.5 + fl * 8;
      tg.group.rotation.y = tg.homeRot + Math.sin(t * 55) * 0.06 * tg.shakeT;
      tg.group.position.x = LAYOUT.TESLA_TARGETS[tg.idx].x + Math.sin(t * 70) * 0.015 * tg.shakeT;
    }
    // capacitor halo pulse
    if (cHalo) { cHalo.material.opacity = 0.28 + 0.08 * Math.sin(t * 2.6); cHalo.scale.setScalar(0.52 + 0.04 * Math.sin(t * 3.1)); }
  };

  shadow(group, true, true);
  api.targets.forEach((tg) => { tg.flash.castShadow = false; tg.flash.receiveShadow = false; });
  return api;
}
