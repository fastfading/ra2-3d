// Lightweight CPU particle bursts + drifting ambient motes (custom Points shaders).
import * as THREE from 'three';

const VERT = /* glsl */`
  attribute float aSize;
  attribute vec3 aColor;
  attribute float aAlpha;
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vColor = aColor; vAlpha = aAlpha;
    vec4 mv = modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * (300.0 / max(1.0, -mv.z));
    gl_Position = projectionMatrix * mv;
  }
`;
const FRAG = /* glsl */`
  varying vec3 vColor;
  varying float vAlpha;
  void main() {
    vec2 c = gl_PointCoord - 0.5;
    float d = length(c);
    float a = smoothstep(0.5, 0.0, d);
    a = pow(a, 2.2);
    gl_FragColor = vec4(vColor * (1.0 + a * 1.7), a * vAlpha);
  }
`;

export class BurstSystem {
  constructor(scene, max = 520) {
    this.max = max;
    this.cursor = 0;
    this.pos = new Float32Array(max * 3);
    this.col = new Float32Array(max * 3);
    this.size = new Float32Array(max);
    this.alpha = new Float32Array(max);
    this.vel = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.maxLife = new Float32Array(max);
    this.grav = new Float32Array(max);
    this.drag = new Float32Array(max);
    this.baseSize = new Float32Array(max);
    this.baseCol = new Float32Array(max * 3);
    for (let i = 0; i < max; i++) { this.pos[i * 3 + 1] = -100; this.alpha[i] = 0; this.size[i] = 0; }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    this.geo = geo;
    this.mat = new THREE.ShaderMaterial({
      vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, toneMapped: false,
    });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    this.points.renderOrder = 20;
    scene.add(this.points);
  }

  spawn({ position, count = 20, colors = [0x9fe8ff], speed = [0.6, 2.2], size = [0.04, 0.11], life = [0.4, 1.1], gravity = -1.2, drag = 1.6, dir = null, spread = 1, radius = 0.05, upBias = 0 }) {
    const c = new THREE.Color();
    for (let n = 0; n < count; n++) {
      const i = this.cursor; this.cursor = (this.cursor + 1) % this.max;
      const r = radius * Math.cbrt(Math.random());
      const th = Math.random() * Math.PI * 2, ph = Math.acos(2 * Math.random() - 1);
      this.pos[i * 3] = position.x + r * Math.sin(ph) * Math.cos(th);
      this.pos[i * 3 + 1] = position.y + r * Math.cos(ph);
      this.pos[i * 3 + 2] = position.z + r * Math.sin(ph) * Math.sin(th);
      let dx = Math.sin(ph) * Math.cos(th) * spread, dy = Math.cos(ph) * spread + upBias, dz = Math.sin(ph) * Math.sin(th) * spread;
      if (dir) { dx += dir.x; dy += dir.y; dz += dir.z; }
      const len = Math.hypot(dx, dy, dz) || 1;
      const sp = speed[0] + Math.random() * (speed[1] - speed[0]);
      this.vel[i * 3] = (dx / len) * sp;
      this.vel[i * 3 + 1] = (dy / len) * sp;
      this.vel[i * 3 + 2] = (dz / len) * sp;
      c.set(colors[(Math.random() * colors.length) | 0]);
      this.baseCol[i * 3] = c.r; this.baseCol[i * 3 + 1] = c.g; this.baseCol[i * 3 + 2] = c.b;
      const l = life[0] + Math.random() * (life[1] - life[0]);
      this.life[i] = l; this.maxLife[i] = l;
      const s = size[0] + Math.random() * (size[1] - size[0]);
      this.baseSize[i] = s;
      this.grav[i] = gravity; this.drag[i] = drag;
      this.alpha[i] = 1;
    }
  }

  update(dt) {
    const { pos, vel, life, maxLife, alpha, size, baseSize, baseCol, col, grav, drag } = this;
    for (let i = 0; i < this.max; i++) {
      if (life[i] <= 0) { if (alpha[i] !== 0) alpha[i] = 0; continue; }
      life[i] -= dt;
      const k = Math.max(0, life[i] / maxLife[i]);
      const dr = Math.exp(-drag[i] * dt);
      vel[i * 3] *= dr; vel[i * 3 + 1] = vel[i * 3 + 1] * dr + grav[i] * dt; vel[i * 3 + 2] *= dr;
      pos[i * 3] += vel[i * 3] * dt; pos[i * 3 + 1] += vel[i * 3 + 1] * dt; pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      alpha[i] = Math.pow(k, 0.7);
      size[i] = baseSize[i] * (0.4 + 0.6 * k);
      col[i * 3] = baseCol[i * 3]; col[i * 3 + 1] = baseCol[i * 3 + 1]; col[i * 3 + 2] = baseCol[i * 3 + 2];
    }
    this.geo.attributes.position.needsUpdate = true;
    this.geo.attributes.aAlpha.needsUpdate = true;
    this.geo.attributes.aSize.needsUpdate = true;
    this.geo.attributes.aColor.needsUpdate = true;
  }
}

// drifting dust / magic motes that hover around the diorama
export class Motes {
  constructor(scene, { count = 110, area = [5.5, 3.6, 3.2], center = [0, 2.2, 0], color = 0x9fc8ff, size = 0.045, opacity = 0.6 } = {}) {
    const r = (() => { let s = 9173; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
    this.count = count;
    this.base = new Float32Array(count * 3);
    this.phase = new Float32Array(count * 3);
    this.pos = new Float32Array(count * 3);
    this.col = new Float32Array(count * 3);
    this.size = new Float32Array(count);
    this.alpha = new Float32Array(count);
    const c = new THREE.Color(color);
    for (let i = 0; i < count; i++) {
      this.base[i * 3] = center[0] + (r() - 0.5) * area[0] * 2;
      this.base[i * 3 + 1] = center[1] + (r() - 0.5) * area[1] * 2;
      this.base[i * 3 + 2] = center[2] + (r() - 0.5) * area[2] * 2;
      this.phase[i * 3] = r() * Math.PI * 2; this.phase[i * 3 + 1] = r() * Math.PI * 2; this.phase[i * 3 + 2] = r() * Math.PI * 2;
      this.col[i * 3] = c.r; this.col[i * 3 + 1] = c.g; this.col[i * 3 + 2] = c.b;
      this.size[i] = size * (0.5 + r());
      this.alpha[i] = opacity * (0.35 + r() * 0.65);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(this.col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(this.size, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(this.alpha, 1));
    this.geo = geo;
    this.mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
    this.points = new THREE.Points(geo, this.mat);
    this.points.frustumCulled = false;
    scene.add(this.points);
  }
  update(t) {
    for (let i = 0; i < this.count; i++) {
      const px = this.phase[i * 3], py = this.phase[i * 3 + 1], pz = this.phase[i * 3 + 2];
      this.pos[i * 3] = this.base[i * 3] + Math.sin(t * 0.32 + px) * 0.35;
      this.pos[i * 3 + 1] = this.base[i * 3 + 1] + Math.sin(t * 0.45 + py) * 0.28 + ((t * 0.05 + py) % 0.4);
      this.pos[i * 3 + 2] = this.base[i * 3 + 2] + Math.cos(t * 0.28 + pz) * 0.3;
    }
    this.geo.attributes.position.needsUpdate = true;
  }
}
