// Procedural textures + shared PBR materials. No external images are used for the 3D scene:
// every texture is painted at runtime on a 2D canvas.
import * as THREE from 'three';

function canvasTexture(w, h, draw, { srgb = true, repeat = null } = {}) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  const ctx = c.getContext('2d');
  draw(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  if (repeat) tex.repeat.set(repeat[0], repeat[1]);
  tex.needsUpdate = true;
  return tex;
}

function rnd(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

// ---------------------------------------------------------------- textures
export function makeHazardTexture() {
  return canvasTexture(256, 64, (ctx, w, h) => {
    ctx.fillStyle = '#e7b420';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#14161a';
    for (let i = -2; i < 10; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 48, 0);
      ctx.lineTo(i * 48 + 24, 0);
      ctx.lineTo(i * 48 + 24 + 64, h);
      ctx.lineTo(i * 48 + 64, h);
      ctx.closePath();
      ctx.fill();
    }
    // wear
    const r = rnd(11);
    for (let i = 0; i < 130; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '20,18,14' : '215,195,150'},${0.05 + r() * 0.12})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 5, 1 + r() * 2);
    }
  }, { repeat: [1, 1] });
}

export function makeConcreteTexture() {
  // colour map for the diorama pad
  const col = canvasTexture(1024, 1024, (ctx, w, h) => {
    ctx.fillStyle = '#6c6a64';
    ctx.fillRect(0, 0, w, h);
    const r = rnd(7);
    // soft mottled patches
    for (let i = 0; i < 260; i++) {
      const x = r() * w, y = r() * h, rad = 20 + r() * 140;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      const tone = r() > 0.5 ? '255,250,235' : '25,24,22';
      g.addColorStop(0, `rgba(${tone},${0.03 + r() * 0.06})`);
      g.addColorStop(1, `rgba(${tone},0)`);
      ctx.fillStyle = g;
      ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // concrete slab seams
    ctx.strokeStyle = 'rgba(20,20,22,0.42)';
    ctx.lineWidth = 5;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo((i * w) / 4, 0); ctx.lineTo((i * w) / 4, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, (i * h) / 4); ctx.lineTo(w, (i * h) / 4); ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(235,230,215,0.13)';
    ctx.lineWidth = 2;
    for (let i = 1; i < 4; i++) {
      ctx.beginPath(); ctx.moveTo((i * w) / 4 + 4, 0); ctx.lineTo((i * w) / 4 + 4, h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, (i * h) / 4 + 4); ctx.lineTo(w, (i * h) / 4 + 4); ctx.stroke();
    }
    // hairline cracks
    ctx.strokeStyle = 'rgba(18,17,17,0.45)';
    for (let i = 0; i < 18; i++) {
      let x = r() * w, y = r() * h;
      ctx.lineWidth = 1 + r() * 2;
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += (r() - 0.5) * 90; y += 20 + r() * 60; ctx.lineTo(x, y); }
      ctx.stroke();
    }
    // oil / scorch stains
    for (let i = 0; i < 24; i++) {
      const x = r() * w, y = r() * h, rad = 18 + r() * 70;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(15,13,12,${0.10 + r() * 0.18})`);
      g.addColorStop(1, 'rgba(15,13,12,0)');
      ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // grit
    for (let i = 0; i < 9000; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '255,250,240' : '0,0,0'},${0.02 + r() * 0.06})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
    }
  });
  return col;
}

export function makeConcreteRoughness() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#b8b8b8';
    ctx.fillRect(0, 0, w, h);
    const r = rnd(23);
    for (let i = 0; i < 90; i++) {
      const x = r() * w, y = r() * h, rad = 12 + r() * 70;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      const v = r() > 0.55 ? 30 : 220;
      g.addColorStop(0, `rgba(${v},${v},${v},${0.25 + r() * 0.35})`);
      g.addColorStop(1, `rgba(${v},${v},${v},0)`);
      ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    for (let i = 0; i < 3500; i++) {
      const v = 90 + r() * 110 | 0;
      ctx.fillStyle = `rgba(${v},${v},${v},0.25)`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 3, 1 + r() * 3);
    }
  }, { srgb: false });
}

export function makeGrungeTexture(seed = 3, base = 190) {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = `rgb(${base},${base},${base})`;
    ctx.fillRect(0, 0, w, h);
    const r = rnd(seed);
    // brushed streaks
    for (let i = 0; i < 700; i++) {
      const y = r() * h, len = 30 + r() * 220;
      const v = base + (r() - 0.5) * 110;
      ctx.strokeStyle = `rgba(${v},${v},${v},${0.06 + r() * 0.12})`;
      ctx.lineWidth = 1 + r() * 2;
      ctx.beginPath(); ctx.moveTo(r() * w, y); ctx.lineTo(r() * w + len, y + (r() - 0.5) * 4); ctx.stroke();
    }
    // paint chips / scratches
    for (let i = 0; i < 200; i++) {
      const v = r() > 0.5 ? 250 : 95;
      ctx.fillStyle = `rgba(${v},${v},${v},${0.06 + r() * 0.13})`;
      const x = r() * w, y = r() * h;
      ctx.fillRect(x, y, 1 + r() * 12, 1 + r() * 3);
    }
    // edge-like grime clouds
    for (let i = 0; i < 40; i++) {
      const x = r() * w, y = r() * h, rad = 20 + r() * 80;
      const g = ctx.createRadialGradient(x, y, 0, x, y, rad);
      g.addColorStop(0, `rgba(70,70,72,${0.08 + r() * 0.1})`);
      g.addColorStop(1, 'rgba(70,70,72,0)');
      ctx.fillStyle = g; ctx.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
  }, { srgb: false });
}

export function makePlaqueTexture(title, sub, accent = '#e8b334') {
  return canvasTexture(1024, 320, (ctx, w, h) => {
    ctx.fillStyle = '#14171c';
    ctx.fillRect(0, 0, w, h);
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0.08)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.0)');
    g.addColorStop(1, 'rgba(0,0,0,0.35)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
    // brushed lines
    const r = rnd(5);
    for (let i = 0; i < 400; i++) {
      ctx.fillStyle = `rgba(255,255,255,${0.015 + r() * 0.03})`;
      ctx.fillRect(0, r() * h, w, 1);
    }
    // border
    ctx.strokeStyle = accent; ctx.lineWidth = 6;
    ctx.strokeRect(18, 18, w - 36, h - 36);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)'; ctx.lineWidth = 2;
    ctx.strokeRect(34, 34, w - 68, h - 68);
    // star
    const star = (cx, cy, R, r2, n = 5) => {
      ctx.beginPath();
      for (let i = 0; i < n * 2; i++) {
        const rr = i % 2 === 0 ? R : r2;
        const a = -Math.PI / 2 + (i * Math.PI) / n;
        ctx[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
      }
      ctx.closePath();
    };
    ctx.fillStyle = accent; star(120, h / 2, 74, 30); ctx.fill();
    ctx.fillStyle = '#14171c'; star(120, h / 2, 36, 15); ctx.fill();
    // title
    ctx.fillStyle = '#f2efe7';
    ctx.font = '700 96px "Arial Narrow", "Helvetica Neue", Arial, sans-serif';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 230, h / 2 - 34);
    ctx.fillStyle = accent;
    ctx.font = '600 38px "Helvetica Neue", Arial, sans-serif';
    ctx.fillText(sub, 234, h / 2 + 56);
    // serial
    ctx.fillStyle = 'rgba(240,236,225,0.55)';
    ctx.font = '500 24px "Courier New", monospace';
    ctx.textAlign = 'right';
    ctx.fillText('RA2 · 3D ARCHIVE · 01', w - 56, h - 58);
  });
}

export function makeFlagTexture(kind = 'soviet') {
  return canvasTexture(512, 320, (ctx, w, h) => {
    if (kind === 'soviet') {
      ctx.fillStyle = '#a9161b'; ctx.fillRect(0, 0, w, h);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, 'rgba(255,255,255,0.08)'); g.addColorStop(1, 'rgba(0,0,0,0.22)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      // gold star + stylised hammer & sickle
      ctx.save();
      ctx.translate(w * 0.5, h * 0.42);
      ctx.fillStyle = '#e9b62c';
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const rr = i % 2 === 0 ? 58 : 24; const a = -Math.PI / 2 + (i * Math.PI) / 5;
        ctx[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      ctx.closePath(); ctx.fill();
      ctx.strokeStyle = '#e9b62c'; ctx.lineWidth = 13; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.arc(0, 4, 40, -0.4, 2.2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-34, 38); ctx.lineTo(34, -34); ctx.stroke();
      ctx.fillStyle = '#e9b62c'; ctx.fillRect(18, -48, 38, 22);
      ctx.restore();
    } else {
      ctx.fillStyle = '#123a8e'; ctx.fillRect(0, 0, w, h);
      ctx.fillStyle = '#eef3fb'; ctx.fillRect(0, 32, w, 18); ctx.fillRect(0, h - 50, w, 18);
      const g = ctx.createLinearGradient(0, 0, w, h);
      g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0.24)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
      ctx.save(); ctx.translate(w * 0.5, h * 0.5);
      ctx.fillStyle = '#eef3fb';
      // stylised prism / eagle wing emblem
      ctx.beginPath();
      ctx.moveTo(0, -76); ctx.lineTo(30, -18); ctx.lineTo(86, -36); ctx.lineTo(42, 12);
      ctx.lineTo(64, 62); ctx.lineTo(0, 34); ctx.lineTo(-64, 62); ctx.lineTo(-42, 12);
      ctx.lineTo(-86, -36); ctx.lineTo(-30, -18); ctx.closePath(); ctx.fill();
      ctx.fillStyle = '#2a7fe0';
      ctx.beginPath(); ctx.moveTo(0, -42); ctx.lineTo(18, 2); ctx.lineTo(0, 30); ctx.lineTo(-18, 2); ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    // cloth weave
    const r = rnd(kind === 'soviet' ? 31 : 47);
    for (let i = 0; i < 1300; i++) {
      ctx.fillStyle = `rgba(${r() > 0.5 ? '255,255,255' : '0,0,0'},${0.02 + r() * 0.03})`;
      ctx.fillRect(r() * w, r() * h, 1 + r() * 14, 1);
    }
  });
}

export function makeWeatheredMetalTexture() {
  return canvasTexture(512, 512, (ctx, w, h) => {
    ctx.fillStyle = '#8d8d8d'; ctx.fillRect(0, 0, w, h);
    const r = rnd(19);
    for (let i = 0; i < 90; i++) {
      const y = r() * h;
      ctx.strokeStyle = `rgba(${r() > 0.5 ? '230,230,230' : '40,40,40'},${0.04 + r() * 0.08})`;
      ctx.lineWidth = 1 + r() * 3;
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y + (r() - 0.5) * 16); ctx.stroke();
    }
    for (let i = 0; i < 260; i++) {
      ctx.fillStyle = `rgba(30,20,14,${0.05 + r() * 0.12})`;
      const x = r() * w, y = r() * h, rad = 4 + r() * 28;
      ctx.beginPath(); ctx.arc(x, y, rad, 0, 7); ctx.fill();
    }
  });
}

// ---------------------------------------------------------------- material library
export function createMaterials(renderer) {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const setAniso = (tex, v = 8) => { tex.anisotropy = Math.min(v, maxAniso); return tex; };

  const concreteMap = setAniso(makeConcreteTexture(), 8);
  concreteMap.repeat.set(1, 1);
  const concreteRough = setAniso(makeConcreteRoughness(), 8);
  concreteRough.repeat.set(1, 1);
  const grunge = setAniso(makeGrungeTexture(3, 190), 8);
  const grungeFine = setAniso(makeGrungeTexture(8, 205), 8);
  const weathered = setAniso(makeWeatheredMetalTexture(), 8);
  const hazard = setAniso(makeHazardTexture(), 8);

  const P = (o) => new THREE.MeshPhysicalMaterial(o);
  const S = (o) => new THREE.MeshStandardMaterial(o);

  const M = {
    textures: { concreteMap, concreteRough, grunge, grungeFine, weathered, hazard },
    // --- metals ---------------------------------------------------------
    chrome: S({ color: 0xdfe6f0, metalness: 1.0, roughness: 0.085, envMapIntensity: 1.45 }),
    chromeDim: S({ color: 0xaab4c2, metalness: 1.0, roughness: 0.17, envMapIntensity: 1.25 }),
    chromeDark: S({ color: 0x6c7684, metalness: 1.0, roughness: 0.22, envMapIntensity: 1.1 }),
    silver: S({ color: 0xc7d0dc, metalness: 0.92, roughness: 0.22, envMapIntensity: 1.2, roughnessMap: grungeFine }),
    silverBright: S({ color: 0xdbe2ec, metalness: 0.9, roughness: 0.16, envMapIntensity: 1.3 }),
    gunmetal: S({ color: 0x4d5764, metalness: 0.88, roughness: 0.34, envMapIntensity: 1.1, roughnessMap: grunge }),
    steelDark: S({ color: 0x222933, metalness: 0.85, roughness: 0.38, envMapIntensity: 1.0, roughnessMap: grunge }),
    steelBlack: S({ color: 0x0f1319, metalness: 0.72, roughness: 0.44, envMapIntensity: 0.9 }),
    copper: S({ color: 0xc47f45, metalness: 1.0, roughness: 0.25, envMapIntensity: 1.25 }),
    copperDark: S({ color: 0x8a4f25, metalness: 1.0, roughness: 0.36, envMapIntensity: 1.05 }),
    brass: S({ color: 0xc99a42, metalness: 0.95, roughness: 0.28, envMapIntensity: 1.2 }),
    gold: S({ color: 0xf2bd42, metalness: 0.9, roughness: 0.24, envMapIntensity: 1.3, emissive: 0x2a1a00, emissiveIntensity: 0.2 }),

    // --- painted armour / ceramic ---------------------------------------
    blueArmor: P({ color: 0x143a94, metalness: 0.5, roughness: 0.3, clearcoat: 0.75, clearcoatRoughness: 0.15, envMapIntensity: 1.0, roughnessMap: grunge }),
    blueDeep: P({ color: 0x0a1d55, metalness: 0.55, roughness: 0.34, clearcoat: 0.6, clearcoatRoughness: 0.2, envMapIntensity: 0.95, roughnessMap: grunge }),
    blueTrim: S({ color: 0x2a5ad0, metalness: 0.7, roughness: 0.28, envMapIntensity: 1.1 }),
    redArmor: P({ color: 0xb0121a, metalness: 0.38, roughness: 0.3, clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 1.05, roughnessMap: grunge }),
    redDeep: P({ color: 0x620b11, metalness: 0.42, roughness: 0.36, clearcoat: 0.65, clearcoatRoughness: 0.18, envMapIntensity: 0.95, roughnessMap: grunge }),
    redRaw: S({ color: 0x8a5a44, metalness: 0.65, roughness: 0.42, envMapIntensity: 1.1, roughnessMap: weathered }),
    ceramic: P({ color: 0xf1eee4, metalness: 0.04, roughness: 0.24, clearcoat: 0.7, clearcoatRoughness: 0.18, envMapIntensity: 1.1 }),
    porcelain: P({ color: 0xf7f4ea, metalness: 0.02, roughness: 0.18, clearcoat: 0.85, clearcoatRoughness: 0.12, envMapIntensity: 1.2 }),

    // --- prism tower special -------------------------------------------
    prismVane: P({ color: 0xd7e2f0, metalness: 0.66, roughness: 0.13, clearcoat: 1.0, clearcoatRoughness: 0.06, envMapIntensity: 1.25, flatShading: true, emissive: 0x16386e, emissiveIntensity: 0.22 }),
    prismVaneBlue: P({ color: 0xa8c6ea, metalness: 0.55, roughness: 0.14, clearcoat: 1.0, clearcoatRoughness: 0.07, envMapIntensity: 1.2, flatShading: true, emissive: 0x184a98, emissiveIntensity: 0.28 }),
    crystal: P({ color: 0xb9eaff, metalness: 0.05, roughness: 0.06, transmission: 0.6, thickness: 0.9, ior: 1.58, attenuationColor: new THREE.Color(0x2a90ff), attenuationDistance: 1.1, envMapIntensity: 1.4, flatShading: true, transparent: true, opacity: 1 }),
    crystalOpaque: P({ color: 0xc9ecff, metalness: 0.15, roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.04, envMapIntensity: 1.4, flatShading: true, emissive: 0x2e9dff, emissiveIntensity: 0.6 }),
    coreCrystal: P({ color: 0xe0f8ff, metalness: 0.1, roughness: 0.04, transmission: 0.45, thickness: 1.6, ior: 1.6, attenuationColor: new THREE.Color(0x38b6ff), attenuationDistance: 1.4, envMapIntensity: 1.5, flatShading: true, emissive: 0x4cc8ff, emissiveIntensity: 1.35 }),
    glassCyan: P({ color: 0x7fdcff, metalness: 0.1, roughness: 0.1, clearcoat: 1.0, emissive: 0x26b0f5, emissiveIntensity: 1.55, transparent: true, opacity: 0.95 }),
    glassCyanDim: S({ color: 0x4298d8, metalness: 0.2, roughness: 0.2, emissive: 0x187fcc, emissiveIntensity: 0.75 }),
    coreGlow: S({ color: 0xcdf3ff, metalness: 0.0, roughness: 0.2, emissive: 0x6bd8ff, emissiveIntensity: 3.0 }),

    // --- tesla coil special --------------------------------------------
    boltCore: new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 3.6, 4.6), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    boltGlow: new THREE.MeshBasicMaterial({ color: new THREE.Color(0.35, 0.9, 1.9), transparent: true, opacity: 0.55, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false }),
    teslaGlow: S({ color: 0xbfe6ff, metalness: 0.0, roughness: 0.2, emissive: 0x63c8ff, emissiveIntensity: 2.6 }),

    // --- environment / diorama ------------------------------------------
    concreteTop: S({ color: 0x88857d, map: concreteMap, roughnessMap: concreteRough, roughness: 0.94, metalness: 0.08, envMapIntensity: 0.6 }),
    concrete: S({ color: 0x6f6c65, map: concreteMap, roughnessMap: concreteRough, roughness: 0.95, metalness: 0.04, envMapIntensity: 0.6 }),
    concreteDark: S({ color: 0x45464a, roughness: 0.86, metalness: 0.08, roughnessMap: concreteRough }),
    slabFrame: S({ color: 0x1b2029, metalness: 0.82, roughness: 0.38, envMapIntensity: 1.25, roughnessMap: grunge }),
    blackTrim: S({ color: 0x0d1015, metalness: 0.6, roughness: 0.48 }),
    wood: S({ color: 0x6f4d2d, roughness: 0.8, metalness: 0.02, roughnessMap: grunge }),
    woodDark: S({ color: 0x3f2c1c, roughness: 0.85, metalness: 0.02 }),
    sandbag: S({ color: 0x9b8660, roughness: 0.95, metalness: 0.02 }),
    sandbagDark: S({ color: 0x766546, roughness: 0.95, metalness: 0.02 }),
    oliveCrate: S({ color: 0x4d5a34, roughness: 0.7, metalness: 0.18, roughnessMap: grunge }),
    rubber: S({ color: 0x14171c, roughness: 0.92, metalness: 0.02 }),
    hazard: S({ map: hazard, color: 0xffffff, roughness: 0.58, metalness: 0.2, envMapIntensity: 0.8 }),
    puddle: P({ color: 0x070c13, metalness: 0.55, roughness: 0.09, clearcoat: 1.0, clearcoatRoughness: 0.05, envMapIntensity: 0.85, transparent: true, opacity: 0.82 }),
    plaque: S({ map: makePlaqueTexture('TESLA COIL', 'SOVIET · TESLA REACTOR TECH', '#e8b334'), color: 0xffffff, metalness: 0.55, roughness: 0.34, envMapIntensity: 0.9 }),
    plaquePrism: S({ map: makePlaqueTexture('PRISM TOWER', 'ALLIED · LIGHT FOCUS ARRAY', '#7fd8ff'), color: 0xffffff, metalness: 0.55, roughness: 0.34, envMapIntensity: 0.9 }),
    targetRedGlow: S({ color: 0xff8a70, metalness: 0.1, roughness: 0.3, emissive: 0xff3a1a, emissiveIntensity: 1.6 }),
    targetBlueGlow: S({ color: 0xa8e4ff, metalness: 0.1, roughness: 0.3, emissive: 0x2fa8ff, emissiveIntensity: 1.8 }),
  };
  // special: flags built per-mesh so the map can differ
  M.flagSoviet = S({ map: makeFlagTexture('soviet'), side: THREE.DoubleSide, roughness: 0.84, metalness: 0.02 });
  M.flagAllied = S({ map: makeFlagTexture('allied'), side: THREE.DoubleSide, roughness: 0.84, metalness: 0.02 });
  return M;
}
