// Small geometry helpers shared by the procedural models.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

export const shadow = (obj, cast = true, receive = true) => {
  obj.traverse((o) => { if (o.isMesh) { o.castShadow = cast; o.receiveShadow = receive; } });
  return obj;
};

export function mesh(geo, mat, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}

export function roundedBox(w, h, d, r, mat, seg = 4) {
  const rr = Math.min(r, Math.min(w, h, d) * 0.48);
  return mesh(new RoundedBoxGeometry(w, h, d, seg, rr), mat);
}

export function box(w, h, d, mat) {
  return mesh(new THREE.BoxGeometry(w, h, d), mat);
}

export function cyl(rTop, rBot, h, mat, seg = 32, open = false) {
  return mesh(new THREE.CylinderGeometry(rTop, rBot, h, seg, 1, open), mat);
}

export function hexBolt(r = 0.05, h = 0.035, mat) {
  return mesh(new THREE.CylinderGeometry(r, r * 1.06, h, 6), mat);
}

export function torus(R, r, mat, seg = 56, ring = 18, arc = Math.PI * 2) {
  return mesh(new THREE.TorusGeometry(R, r, ring, seg, arc), mat);
}

// Flat (XZ) torus ring at a world/local height — avoids the rotate-then-translate trap
// where Object3D.translateY moves along the rotated local axis instead of world Y.
export function ringY(R, r, mat, y, x = 0, z = 0, seg = 64, ring = 10) {
  const m = mesh(new THREE.TorusGeometry(R, r, ring, seg), mat);
  m.rotation.x = Math.PI / 2;
  m.position.set(x, y, z);
  return m;
}

export function lathe(profile, mat, seg = 48) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(Math.max(r, 0.0001), y));
  return mesh(new THREE.LatheGeometry(pts, seg), mat);
}

// Extrude a 2D polygon (array of [x,y]) along +Z with bevelled edges, centred on Z.
export function extrudePoly(pts, depth, bevel = 0.03, mat, { curveSegments = 12, bevelSegments = 3, center = true } = {}) {
  const shape = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? shape.lineTo(x, y) : shape.moveTo(x, y)));
  shape.closePath();
  const bevelEnabled = bevel > 0;
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth, bevelEnabled, bevelThickness: bevel, bevelSize: bevel, bevelSegments, curveSegments, steps: 1,
  });
  geo.translate(0, 0, center ? -depth / 2 : 0);
  return mesh(geo, mat);
}

// Loft closed rings along Y. sections = [{y, pts:[[x,z],...]}] (same point count).
// Builds non-indexed triangles for crisp flat facets.
export function loftY(sections, { capStart = true, capEnd = true } = {}) {
  const pos = [];
  const pushTri = (a, b, c) => { pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]); };
  const P = (s, p) => [p[0], s.y, p[1]];
  for (let k = 0; k < sections.length - 1; k++) {
    const A = sections[k], B = sections[k + 1];
    const n = A.pts.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const p0 = P(A, A.pts[i]), p1 = P(A, A.pts[j]), q0 = P(B, B.pts[i]), q1 = P(B, B.pts[j]);
      pushTri(p0, q0, p1);
      pushTri(q0, q1, p1);
    }
  }
  const cap = (s, top) => {
    const c = [0, s.y, 0];
    const n = s.pts.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n;
      const a = P(s, s.pts[i]), b = P(s, s.pts[j]);
      if (top) pushTri(c, b, a); else pushTri(c, a, b);
    }
  };
  if (capStart) cap(sections[0], false);
  if (capEnd) cap(sections[sections.length - 1], true);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

export function polyRing(r, n, { rot = 0, sx = 1, sz = 1 } = {}) {
  const pts = [];
  for (let i = 0; i < n; i++) {
    const a = rot + (i / n) * Math.PI * 2;
    pts.push([Math.cos(a) * r * sx, Math.sin(a) * r * sz]);
  }
  return pts;
}

export function tubeAlong(points, radius, mat, { tubular = 64, radial = 8, closed = false } = {}) {
  const curve = new THREE.CatmullRomCurve3(points.map((p) => (p.isVector3 ? p : new THREE.Vector3(...p))), closed, 'catmullrom', 0.4);
  return mesh(new THREE.TubeGeometry(curve, tubular, radius, radial, closed), mat);
}

export function helixPoints(radius, turns, y0, y1, segs = 96) {
  const pts = [];
  for (let i = 0; i <= segs; i++) {
    const t = i / segs;
    const a = t * turns * Math.PI * 2;
    pts.push([Math.cos(a) * radius, y0 + (y1 - y0) * t, Math.sin(a) * radius]);
  }
  return pts;
}

// ---------- glow sprites (procedural radial gradients, additive)
let _glowTex = null;
export function glowTexture() {
  if (_glowTex) return _glowTex;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128);
  g.addColorStop(0.0, 'rgba(255,255,255,1)');
  g.addColorStop(0.18, 'rgba(255,255,255,0.85)');
  g.addColorStop(0.4, 'rgba(200,235,255,0.38)');
  g.addColorStop(0.72, 'rgba(120,190,255,0.10)');
  g.addColorStop(1.0, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, 256, 256);
  _glowTex = new THREE.CanvasTexture(c);
  _glowTex.colorSpace = THREE.SRGBColorSpace;
  return _glowTex;
}

export function glowSprite(color, size = 1, opacity = 0.9) {
  const mat = new THREE.SpriteMaterial({
    map: glowTexture(), color, transparent: true, opacity,
    blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, toneMapped: false,
  });
  const s = new THREE.Sprite(mat);
  s.scale.setScalar(size);
  return s;
}

export function glowMat(color, opacity = 0.8) {
  return new THREE.MeshBasicMaterial({ color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false });
}

export function easeInOutCubic(t) { return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }
export function easeOutBack(t) { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); }
export const clamp01 = (v) => Math.max(0, Math.min(1, v));
export const lerp = (a, b, t) => a + (b - a) * t;
