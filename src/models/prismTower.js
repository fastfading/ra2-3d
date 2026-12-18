// Allied Prism Tower — rebuilt from scratch with Three.js procedural geometry.
// Blue octagonal armoured base, silver-white shaft with glowing glass slots,
// tiered blue/silver capital, and a crown of 8 faceted prism vanes around a
// luminous crystal core.
import * as THREE from 'three';
import {
  mesh, roundedBox, box, cyl, hexBolt, torus, ringY, lathe, extrudePoly, loftY, polyRing,
  tubeAlong, glowSprite, glowMat, shadow,
} from './helpers.js';

const TAU = Math.PI * 2;

function buildBase(M) {
  const g = new THREE.Group();
  // stepped octagonal plinth
  const p1 = mesh(new THREE.CylinderGeometry(1.00, 1.045, 0.11, 8), M.blueDeep, 0, 0.055, 0);
  p1.rotation.y = Math.PI / 8; g.add(p1);
  const p2 = mesh(new THREE.CylinderGeometry(0.86, 0.90, 0.085, 8), M.blueArmor, 0, 0.15, 0);
  p2.rotation.y = Math.PI / 8; g.add(p2);
  // silver trim rings
  g.add(ringY(0.895, 0.028, M.silver, 0.19, 0, 0, 64, 10));
  g.add(ringY(1.005, 0.022, M.silver, 0.025, 0, 0, 64, 10));
  g.add(ringY(0.86, 0.016, M.blueTrim, 0.105, 0, 0, 64, 8));
  // top deck disc
  g.add(mesh(new THREE.CylinderGeometry(0.80, 0.82, 0.045, 64), M.steelDark, 0, 0.215, 0));

  // 8 armoured blue buttresses
  const outline = [
    [0.44, 0.06], [1.005, 0.06], [1.005, 0.155], [0.875, 0.44], [0.72, 0.585], [0.44, 0.585],
  ];
  const buttGeo = (() => {
    const sh = new THREE.Shape();
    outline.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.27, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.032, bevelSegments: 4, curveSegments: 8, steps: 1 });
    geo.translate(0, 0, -0.135);
    return geo;
  })();
  const plateGeo = new THREE.BoxGeometry(0.052, 0.18, 0.12);
  const slotGeo = new THREE.BoxGeometry(0.022, 0.022, 0.085);
  vanesBase: for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * Math.PI / 4;
    const grp = new THREE.Group();
    grp.rotation.y = -a;
    grp.add(mesh(buttGeo, k % 2 === 0 ? M.blueArmor : M.blueArmor));
    // silver inset plate riding the sloped outer face
    const plate = new THREE.Group();
    plate.position.set(0.912, 0.305, 0);
    plate.rotation.z = -0.43;
    const pm = mesh(plateGeo, M.silver, 0, 0, 0);
    plate.add(pm);
    // dark slots on the plate
    for (let s = -1; s <= 1; s++) {
      const sl = mesh(slotGeo, M.steelBlack, 0.032, s * 0.05, 0);
      plate.add(sl);
    }
    grp.add(plate);
    // hex bolts on the buttress top face
    for (const z of [-0.075, 0.075]) {
      const b = hexBolt(0.022, 0.022, M.silverBright);
      b.position.set(0.68, 0.60, z);
      b.rotation.x = 0; grp.add(b);
    }
    // cyan marker on base ring
    const mark = roundedBox(0.11, 0.042, 0.055, 0.014, M.glassCyan, 2);
    mark.position.set(0.585, 0.605, 0);
    mark.rotation.z = 0.62;
    grp.add(mark);
    g.add(grp);
  }

  // central silver / white drum
  g.add(lathe([
    [0, 0.16], [0.76, 0.16], [0.77, 0.24], [0.73, 0.30], [0.68, 0.34],
    [0.66, 0.56], [0.62, 0.62], [0.54, 0.66], [0.40, 0.68], [0, 0.68],
  ], M.silver, 64));
  // drum bands
  g.add(ringY(0.69, 0.03, M.blueArmor, 0.33, 0, 0, 72, 12));
  g.add(ringY(0.675, 0.028, M.blueArmor, 0.37, 0, 0, 72, 12));
  g.add(ringY(0.648, 0.026, M.silverBright, 0.58, 0, 0, 72, 12));
  g.add(ringY(0.565, 0.03, M.silverBright, 0.665, 0, 0, 72, 12));
  // bolts on the second step
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * TAU + 0.12;
    const b = hexBolt(0.026, 0.022, M.silverBright);
    b.position.set(Math.cos(a) * 0.79, 0.203, Math.sin(a) * 0.79);
    g.add(b);
  }
  // glowing base vents around drum
  for (let i = 0; i < 8; i++) {
    const a = (i + 0.5) * Math.PI / 4;
    const v = roundedBox(0.05, 0.17, 0.075, 0.02, M.glassCyanDim, 2);
    v.position.set(Math.cos(a) * 0.695, 0.48, Math.sin(a) * 0.695);
    v.rotation.y = -a;
    g.add(v);
  }
  return g;
}

function buildShaft(M, api) {
  const g = new THREE.Group();
  // main pearl-white shaft
  g.add(lathe([
    [0, 0.62], [0.335, 0.62], [0.345, 0.68], [0.31, 0.73], [0.298, 0.82],
    [0.288, 1.60], [0.278, 2.46], [0.30, 2.56], [0.34, 2.62], [0.34, 2.70], [0, 2.70],
  ], M.silver, 64));
  // darker inner spine visible between struts
  g.add(cyl(0.30, 0.31, 1.98, M.steelDark, 48).translateY(1.66));

  // glowing glass slots (6) + bright inner core strips
  const slotGeo = new THREE.CylinderGeometry(0.318, 0.322, 1.46, 14, 1, true, -0.17, 0.34);
  const coreGeo = new THREE.CylinderGeometry(0.326, 0.328, 1.26, 8, 1, true, -0.045, 0.09);
  const glassSlots = [];
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU;
    const slot = new THREE.Mesh(slotGeo, M.glassCyan);
    slot.rotation.y = -a + Math.PI / 2; // cylinder theta start at +X.. approximate; rotation aligns middle to angle a
    slot.position.y = 1.63;
    // we want slot centre along radial at angle a; cylinder theta=0 points +X -> with rot y=-a centre at angle a
    slot.rotation.y = -a;
    slot.castShadow = false; slot.receiveShadow = false;
    g.add(slot); glassSlots.push(slot);
    const core = new THREE.Mesh(coreGeo, M.coreGlow);
    core.rotation.y = -a; core.position.y = 1.63; core.castShadow = false;
    g.add(core);
  }
  // silver vertical struts at angles between slots
  const strutGeo = (() => {
    const pts = [[0.30, 0.82], [0.39, 0.82], [0.41, 0.95], [0.41, 2.36], [0.38, 2.52], [0.30, 2.54]];
    const sh = new THREE.Shape();
    pts.forEach(([x, y], i) => (i ? sh.lineTo(x, y) : sh.moveTo(x, y)));
    sh.closePath();
    const geo = new THREE.ExtrudeGeometry(sh, { depth: 0.085, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.022, bevelSegments: 3, curveSegments: 6, steps: 1 });
    geo.translate(0, 0, -0.0425);
    return geo;
  })();
  for (let k = 0; k < 6; k++) {
    const a = (k / 6) * TAU + Math.PI / 6;
    const m = mesh(strutGeo, M.silverBright);
    m.rotation.y = -a;
    g.add(m);
  }
  // frame rings
  g.add(ringY(0.345, 0.045, M.blueArmor, 0.86, 0, 0, 64, 14));
  g.add(ringY(0.345, 0.045, M.blueArmor, 2.38, 0, 0, 64, 14));
  g.add(ringY(0.36, 0.028, M.silverBright, 0.78, 0, 0, 64, 12));
  g.add(ringY(0.355, 0.026, M.silverBright, 2.47, 0, 0, 64, 12));
  g.add(ringY(0.40, 0.045, M.silver, 2.62, 0, 0, 64, 14));

  // cables along the surface
  const cableMat = M.steelBlack;
  for (const side of [-1, 1]) {
    const pts = [];
    for (let i = 0; i <= 10; i++) {
      const t = i / 10;
      const y = 0.70 + t * 1.92;
      const ang = side * (0.62 + 0.06 * Math.sin(t * Math.PI * 3)) + Math.PI / 6 * 0; // near glass edge
      const r = 0.36 + 0.02 * Math.sin(t * 8);
      pts.push(new THREE.Vector3(Math.cos(ang) * r, y, Math.sin(ang) * r));
    }
    g.add(tubeAlong(pts, 0.022, cableMat, { tubular: 48, radial: 8 }));
    for (const yy of [1.02, 1.62, 2.2]) {
      const t = (yy - 0.70) / 1.92;
      const ang = side * 0.62;
      const r = 0.385;
      const cl = mesh(new THREE.BoxGeometry(0.08, 0.055, 0.085), M.silverBright);
      cl.position.set(Math.cos(ang) * r, yy, Math.sin(ang) * r);
      cl.rotation.y = -ang;
      g.add(cl);
    }
  }
  api.glassSlots = glassSlots;
  return g;
}

function buildCapital(M) {
  const g = new THREE.Group();
  // lower flared blue bowl
  g.add(lathe([
    [0.32, 2.60], [0.47, 2.62], [0.60, 2.67], [0.66, 2.74], [0.665, 2.80], [0.62, 2.84], [0.50, 2.85], [0.50, 2.85],
  ], M.blueArmor, 64));
  // dark ring
  g.add(lathe([[0.46, 2.84], [0.57, 2.84], [0.585, 2.89], [0.55, 2.94], [0.44, 2.94]], M.steelDark, 64));
  // silver torus bulge
  g.add(ringY(0.535, 0.085, M.silverBright, 2.925, 0, 0, 64, 20));
  // upper blue tiers
  g.add(lathe([[0.40, 2.94], [0.57, 2.95], [0.575, 3.01], [0.51, 3.055], [0.45, 3.085], [0.33, 3.11], [0.24, 3.11]], M.blueArmor, 64));
  g.add(lathe([[0.28, 3.07], [0.42, 3.075], [0.43, 3.12], [0.38, 3.155], [0.24, 3.17]], M.steelDark, 64));
  g.add(ringY(0.33, 0.03, M.silverBright, 3.155, 0, 0, 64, 12));
  // 4 radial gussets under the bowl
  const gus = new THREE.BoxGeometry(0.20, 0.16, 0.085);
  for (let k = 0; k < 4; k++) {
    const a = (k + 0.5) * Math.PI / 2;
    const m = mesh(gus, M.silverBright);
    m.position.set(Math.cos(a) * 0.52, 2.60, Math.sin(a) * 0.52);
    m.rotation.y = -a;
    m.rotation.z = 0.42;
    g.add(m);
  }
  // neck
  g.add(lathe([
    [0, 3.12], [0.21, 3.12], [0.205, 3.20], [0.185, 3.25], [0.185, 3.34], [0.21, 3.38], [0, 3.38],
  ], M.silverBright, 48));
  g.add(ringY(0.215, 0.028, M.blueArmor, 3.22, 0, 0, 48, 12));
  g.add(ringY(0.21, 0.025, M.silverBright, 3.31, 0, 0, 48, 12));
  // 4 small dark struts connecting bowl to hub
  for (let k = 0; k < 4; k++) {
    const a = k * Math.PI / 2 + Math.PI / 4;
    const strut = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.36, 10), M.steelDark);
    strut.position.set(Math.cos(a) * 0.34, 3.115, Math.sin(a) * 0.34);
    strut.rotation.z = Math.cos(a) * -0.45;
    strut.rotation.x = Math.sin(a) * 0.45;
    g.add(strut);
  }
  return g;
}

function buildCrown(M, api) {
  const g = new THREE.Group();
  // hub: octagonal blue platform + silver rings
  const hub = mesh(new THREE.CylinderGeometry(0.54, 0.58, 0.13, 8), M.blueArmor, 0, 3.38, 0);
  hub.rotation.y = Math.PI / 8; g.add(hub);
  const hub2 = mesh(new THREE.CylinderGeometry(0.47, 0.51, 0.075, 8), M.blueDeep, 0, 3.475, 0);
  hub2.rotation.y = Math.PI / 8; g.add(hub2);
  g.add(ringY(0.545, 0.032, M.silverBright, 3.425, 0, 0, 64, 12));
  g.add(ringY(0.445, 0.03, M.steelDark, 3.515, 0, 0, 64, 10));
  g.add(cyl(0.27, 0.31, 0.08, M.silverBright, 48).translateY(3.53));
  g.add(ringY(0.565, 0.02, M.blueTrim, 3.335, 0, 0, 64, 8));

  // emitter gems around the hub skirt
  const gemGeo = new THREE.OctahedronGeometry(0.06, 0);
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * Math.PI / 4;
    const gem = mesh(gemGeo, M.glassCyan);
    gem.position.set(Math.cos(a) * 0.585, 3.365, Math.sin(a) * 0.585);
    gem.scale.set(1, 1.35, 1);
    gem.castShadow = false;
    g.add(gem);
  }

  // ---- outer prism vanes (8)
  const ts = [0, 0.14, 0.42, 0.74, 0.93, 1.0];
  const vaneSections = ts.map((t, idx) => {
    const y = 3.46 + 1.36 * t;
    const rc = 0.33 + 0.455 * Math.pow(t, 1.06);
    const top = idx === ts.length - 1;
    const th = top ? 0.10 : 0.105 + 0.065 * t;
    const tw = top ? 0.10 : 0.09 + 0.082 * t;
    return { y, pts: [[rc + th, 0], [rc + th * 0.42, tw], [rc - th * 0.5, tw * 0.9], [rc - th, 0], [rc - th * 0.5, -tw * 0.9], [rc + th * 0.42, -tw]] };
  });
  const vaneGeo = loftY(vaneSections);
  const outerVanes = [];
  for (let k = 0; k < 8; k++) {
    const a = k * Math.PI / 4;
    const v = mesh(vaneGeo, M.prismVane);
    v.rotation.y = -a;
    g.add(v); outerVanes.push(v);
    // bright ridge inlay along the outward face
    const ridgeT = [0.16, 0.48, 0.8, 0.95];
    const ridgeSections = ridgeT.map((t, idx) => {
      const y = 3.46 + 1.36 * t;
      const rc = 0.33 + 0.455 * Math.pow(t, 1.06) + (0.105 + 0.065 * t) * 0.86;
      const th = 0.038 - 0.01 * idx;
      const tw = 0.022;
      return { y, pts: [[rc + th, 0], [rc, tw], [rc - th, 0], [rc, -tw]] };
    });
    const ridge = mesh(loftY(ridgeSections), M.prismVaneBlue);
    ridge.rotation.y = -a;
    ridge.castShadow = false;
    g.add(ridge);
  }

  // ---- inner glowing crystal blades sitting in the gaps (8, offset 22.5°)
  const bladeT = [0, 0.25, 0.6, 0.86, 1.0];
  const bladeSections = bladeT.map((t, idx) => {
    const y = 3.5 + 1.07 * t;
    const rc = 0.26 + 0.30 * Math.pow(t, 1.1);
    const top = idx === bladeT.length - 1;
    const th = top ? 0.025 : 0.065 - 0.02 * t;
    const tw = top ? 0.025 : 0.055 - 0.012 * t;
    return { y, pts: [[rc + th, 0], [rc, tw], [rc - th, 0], [rc, -tw]] };
  });
  const bladeGeo = loftY(bladeSections);
  const innerBlades = [];
  for (let k = 0; k < 8; k++) {
    const a = (k + 0.5) * Math.PI / 4;
    const b = mesh(bladeGeo, M.crystalOpaque);
    b.rotation.y = -a;
    b.castShadow = false; b.receiveShadow = false;
    g.add(b); innerBlades.push(b);
  }

  // ---- central core crystal (tall octagonal gem spire)
  const coreProfile = [
    [3.50, 0.075], [3.58, 0.16], [3.92, 0.20], [4.36, 0.17], [4.74, 0.125], [4.98, 0.07], [5.10, 0.004],
  ];
  const coreSections = coreProfile.map(([y, r]) => ({ y, pts: polyRing(r, 8, { rot: Math.PI / 8 }) }));
  const coreCrystal = mesh(loftY(coreSections), M.coreCrystal);
  coreCrystal.castShadow = false; coreCrystal.receiveShadow = false;
  g.add(coreCrystal);

  // inner glow rod + halo sprites + point light
  const glowRod = mesh(new THREE.CylinderGeometry(0.055, 0.085, 1.32, 12), M.coreGlow, 0, 4.12, 0);
  glowRod.castShadow = false; glowRod.receiveShadow = false;
  g.add(glowRod);

  const halo = glowSprite(0x8fe6ff, 1.35, 0.34);
  halo.position.set(0, 4.08, 0); g.add(halo);
  const halo2 = glowSprite(0xc9f6ff, 0.7, 0.42);
  halo2.position.set(0, 4.15, 0); g.add(halo2);

  const coreLight = new THREE.PointLight(0x5fd6ff, 9, 7.5, 2.0);
  coreLight.position.set(0, 4.02, 0);
  g.add(coreLight);

  // orbiting shard crystals
  const orbit = new THREE.Group();
  const shards = [];
  const shardDefs = [
    [1.02, 3.95, 0.085, 0.0], [0.92, 4.42, 0.06, 1.2], [1.08, 4.66, 0.07, 2.4],
    [0.78, 4.86, 0.052, 3.3], [0.98, 3.62, 0.05, 4.6],
  ];
  for (const [rad, y, s, ph] of shardDefs) {
    const shard = mesh(new THREE.OctahedronGeometry(s, 0), M.crystalOpaque);
    shard.castShadow = false; shard.receiveShadow = false;
    shard.scale.set(0.8, 1.9, 0.8);
    orbit.add(shard); shards.push({ mesh: shard, rad, y, ph });
  }
  g.add(orbit);

  // charge / fire FX helpers
  const fxGroup = new THREE.Group();
  const ring1 = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.022, 8, 64), glowMat(0x9fe9ff, 0));
  ring1.rotation.x = Math.PI / 2; ring1.position.y = 4.12; fxGroup.add(ring1);
  const ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.04, 0.016, 8, 64), glowMat(0xbff3ff, 0));
  ring2.rotation.x = Math.PI / 2; ring2.position.y = 3.78; fxGroup.add(ring2);
  const ring3 = new THREE.Mesh(new THREE.TorusGeometry(0.58, 0.02, 8, 64), glowMat(0xffffff, 0));
  ring3.rotation.x = Math.PI / 2; ring3.position.y = 4.55; fxGroup.add(ring3);
  g.add(fxGroup);

  api.outerVanes = outerVanes;
  api.innerBlades = innerBlades;
  api.coreCrystal = coreCrystal;
  api.glowRod = glowRod;
  api.halo = halo; api.halo2 = halo2;
  api.coreLight = coreLight;
  api.orbit = orbit; api.shards = shards;
  api.fxRings = [ring1, ring2, ring3];
  api.fxGroup = fxGroup;
  return g;
}

export function buildPrismTower(M, { fireBeam } = {}) {
  const group = new THREE.Group();
  const api = {
    group, charge: 0, fireT: 0, firing: false, mode: 'idle',
    beamOrigin: new THREE.Vector3(),
    chargePower: 0,
  };
  const base = buildBase(M);
  const shaft = buildShaft(M, api);
  const capital = buildCapital(M);
  const crown = buildCrown(M, api);
  group.add(base, shaft, capital, crown);
  shadow(group, true, true);
  // crystals / glow rods should not receive heavy shadows
  for (const o of [api.coreCrystal, api.glowRod, api.halo, api.halo2, ...api.innerBlades]) {
    if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; }
  }

  api.update = (t, dt) => {
    // idle pulse
    const pulse = 0.5 + 0.5 * Math.sin(t * 1.9);
    const fire = api.fireT; // 0..1 envelope driven by main/beam fx
    const c = api.charge; // 0..1 during wind-up
    const power = Math.max(c, fire);
    api.glowRod.material.emissiveIntensity = 2.4 + pulse * 0.7 + c * 5 + fire * 8;
    api.coreLight.intensity = 4.2 + pulse * 1.3 + c * 18 + fire * 34;
    api.halo.material.opacity = 0.24 + pulse * 0.06 + power * 0.34;
    api.halo.scale.setScalar(1.3 + pulse * 0.08 + power * 0.65);
    api.halo2.material.opacity = 0.30 + power * 0.34;
    api.halo2.scale.setScalar(0.68 + power * 0.3);
    for (const s of api.glassSlots) s.material.emissiveIntensity = 1.5 + 0.32 * Math.sin(t * 2.4) + power * 1.3;
    // slow rotation of orbiting shards
    for (const s of api.shards) {
      const a = t * 0.42 + s.ph;
      s.mesh.position.set(Math.cos(a) * s.rad, s.y + Math.sin(t * 1.3 + s.ph) * 0.06, Math.sin(a) * s.rad);
      s.mesh.rotation.y = t * 1.4 + s.ph;
      s.mesh.rotation.x = t * 0.7 + s.ph * 0.5;
    }
    api.orbit.rotation.y = t * 0.12;
    // fx rings: charge-up expanding then fade
    api.fxRings[0].material.opacity = power * 0.75;
    api.fxRings[1].material.opacity = power * 0.55;
    api.fxRings[2].material.opacity = power * 0.65;
    const sc1 = 1 + c * 0.35 + fire * 0.9 + Math.sin(t * 5) * 0.03 * power;
    api.fxRings[0].scale.setScalar(sc1);
    api.fxRings[1].scale.setScalar(1 + fire * 1.4 + c * 0.28);
    api.fxRings[2].scale.setScalar(1 + c * 0.3 + fire * 0.7);
    api.fxRings[0].rotation.z = t * 1.4;
    api.fxRings[1].rotation.z = -t * 0.9;
    api.fxRings[2].rotation.z = t * 2.0;
  };
  group.updateMatrixWorld(true);
  api.beamOrigin.set(0, 4.12, 0);
  api.getCrownWorld = (v = new THREE.Vector3()) => v.copy(api.beamOrigin).applyMatrix4(group.matrixWorld);
  return api;
}
