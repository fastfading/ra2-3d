// Prism Tower charge-up + sky-piercing light beam effect.
import * as THREE from 'three';
import { glowSprite, glowMat } from '../models/helpers.js';

export class PrismBeamFX {
  constructor(scene, bursts) {
    this.scene = scene;
    this.bursts = bursts;
    this.active = false;
    this.time = 0;
    this.charge = 0;
    this.fire = 0;
    this.origin = new THREE.Vector3();
    this.basePos = new THREE.Vector3();
    this.dir = new THREE.Vector3(0.62, 0.74, -0.25).normalize();
    this.len = 26;

    const g = new THREE.Group();
    g.visible = false;
    const cyl = (open = true) => new THREE.CylinderGeometry(1, 1, 1, 20, 1, open);
    this.glowOuter = new THREE.Mesh(cyl(true), glowMat(0x53c8ff, 0.22));
    this.glowMid = new THREE.Mesh(cyl(true), glowMat(0x9fe8ff, 0.55));
    this.core = new THREE.Mesh(cyl(true), new THREE.MeshBasicMaterial({ color: new THREE.Color(2.8, 3.4, 4.2), transparent: true, opacity: 0.96, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    this.inner = new THREE.Mesh(cyl(true), new THREE.MeshBasicMaterial({ color: new THREE.Color(0.45, 1.5, 2.8), transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
    g.add(this.glowOuter, this.glowMid, this.core, this.inner);

    this.flareOrigin = glowSprite(0x9fe8ff, 1.5, 0.0);
    this.flareCore = glowSprite(0xe8fbff, 0.8, 0.0);
    this.flareEnd = glowSprite(0xa8ecff, 2.8, 0.0);
    g.add(this.flareOrigin, this.flareCore, this.flareEnd);

    this.ring1 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.02, 8, 96), glowMat(0x86e3ff, 0));
    this.ring1.rotation.x = Math.PI / 2;
    this.ring2 = new THREE.Mesh(new THREE.TorusGeometry(1, 0.014, 8, 96), glowMat(0xd2f6ff, 0));
    this.ring2.rotation.x = Math.PI / 2;
    const rings = new THREE.Group();
    rings.add(this.ring1, this.ring2);
    scene.add(g, rings);
    this.group = g; this.rings = rings;

    this.rayGroup = new THREE.Group();
    this.rays = [];
    for (let i = 0; i < 6; i++) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.004, 1, 6), glowMat(0xbff2ff, 0));
      m.visible = false;
      this.rayGroup.add(m); this.rays.push(m);
    }
    scene.add(this.rayGroup);
    this._spawnAcc = 0;
  }

  trigger(origin, basePos, dir = null) {
    this.origin.copy(origin);
    this.basePos.copy(basePos);
    if (dir) this.dir.copy(dir).normalize();
    this.active = true; this.time = 0; this.charge = 0; this.fire = 0;
    this._spawnAcc = 0;
    this.group.visible = true;
    this.rings.position.set(basePos.x, basePos.y + 0.04, basePos.z);
    this.rings.visible = true;
    this.bursts.spawn({
      position: origin, count: 34, colors: [0xbff2ff, 0x6fd6ff, 0xffffff],
      speed: [0.4, 1.6], size: [0.03, 0.09], life: [0.5, 1.2], gravity: 0.25, drag: 2.2, radius: 0.15,
    });
  }

  update(t, dt, origin) {
    if (!this.active) return false;
    this.time += dt;
    if (origin) this.origin.copy(origin);
    const T = this.time;
    const CHARGE_END = 0.95, FIRE_END = 1.85, TOTAL = 3.05;
    if (T >= TOTAL) {
      this.active = false; this.charge = 0; this.fire = 0;
      this.group.visible = false; this.rings.visible = false; this.rayGroup.visible = false;
      return false;
    }
    // envelopes
    const c = T < CHARGE_END ? Math.pow(T / CHARGE_END, 1.6) : 0;
    const f = T < CHARGE_END ? 0 : (T < FIRE_END ? 1 : Math.max(0, 1 - (T - FIRE_END) / (TOTAL - FIRE_END)));
    this.charge = c;
    this.fire = f * (0.86 + 0.14 * Math.sin(t * 70));
    const env = Math.max(c, this.fire);

    const dir = this.dir, originV = this.origin;
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
    this.group.quaternion.copy(q);
    this.group.position.copy(originV);   // group sits at the emitter; local +Y is the beam axis
    const L = this.len;
    // during charge: a thin probe beam grows; during fire: full beam
    const len = T < CHARGE_END ? 0.2 + c * 5.5 : L;
    const flick = 0.9 + 0.1 * Math.sin(t * 55) + 0.05 * Math.sin(t * 133);
    const rCore = (T < CHARGE_END ? 0.014 + c * 0.032 : 0.095 * flick * (0.4 + 0.6 * this.fire));
    const rMid = (T < CHARGE_END ? 0.045 + c * 0.09 : 0.245 * flick * (0.35 + 0.65 * this.fire));
    const rOut = (T < CHARGE_END ? 0.11 + c * 0.22 : 0.58 * flick * (0.35 + 0.65 * this.fire));
    const place = (m, r) => {
      m.position.set(0, len / 2, 0);   // local space of the rotated group
      m.scale.set(r, len, r);
      m.visible = r > 0.0005;
    };
    place(this.core, rCore * 0.5);
    place(this.inner, rCore);
    place(this.glowMid, rMid);
    place(this.glowOuter, rOut);
    this.core.material.opacity = 0.9 + 0.1 * flick;
    this.inner.material.opacity = (T < CHARGE_END ? 0.55 * c : 0.8 * this.fire);
    this.glowMid.material.opacity = (T < CHARGE_END ? 0.28 * c : 0.5 * this.fire);
    this.glowOuter.material.opacity = (T < CHARGE_END ? 0.10 * c : 0.20 * this.fire);

    // flare sprites (local to the beam group: origin at 0, far end at +Y*len)
    this.flareOrigin.position.set(0, 0, 0);
    this.flareOrigin.material.opacity = Math.min(0.9, env * 0.85);
    this.flareOrigin.scale.setScalar(1.2 + c * 1.0 + this.fire * 1.6);
    this.flareCore.position.set(0, 0, 0);
    this.flareCore.material.opacity = Math.min(1, env * 1.0);
    this.flareCore.scale.setScalar(0.5 + c * 0.7 + this.fire * 1.3);
    this.flareEnd.position.set(0, len, 0);
    this.flareEnd.material.opacity = T < CHARGE_END ? c * 0.6 : this.fire * 0.95;
    this.flareEnd.scale.setScalar(1.2 + this.fire * 3.2 + c * 0.6);

    // ground shock rings
    const rt = clamp01((T - CHARGE_END + 0.12) / 1.25);
    const rr = 0.22 + rt * 2.15;
    this.ring1.scale.setScalar(rr);
    this.ring2.scale.setScalar(0.22 + clamp01(rt * 0.82) * 2.45);
    this.ring1.material.opacity = (1 - rt) * 0.44 * (0.4 + 0.6 * env);
    this.ring2.material.opacity = (1 - rt) * 0.28 * (0.4 + 0.6 * env);
    this.rings.visible = (1 - rt) > 0.01;

    // converging charge rays around crown
    this.rayGroup.visible = T < CHARGE_END + 0.1 || this.fire > 0.05;
    const rayOpacity = Math.max(c * 0.65, this.fire * 0.55);
    for (let i = 0; i < this.rays.length; i++) {
      const m = this.rays[i];
      const ang = (i / this.rays.length) * Math.PI * 2 + t * (0.8 + c * 2.5);
      const rad = (1.25 - c * 0.55) * (1 + 0.15 * Math.sin(t * 7 + i));
      const p0 = new THREE.Vector3(originV.x + Math.cos(ang) * rad, originV.y + 0.15 + 0.45 * Math.sin(ang * 2 + i * 1.7), originV.z + Math.sin(ang) * rad);
      const p1 = originV.clone().add(new THREE.Vector3(0, 0.35 * Math.sin(t * 9 + i), 0));
      const dirR = p0.clone().sub(p1); const lenR = dirR.length();
      m.position.copy(p1).addScaledVector(dirR, 0.5);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dirR.normalize());
      m.scale.set(1, lenR, 1);
      m.material.opacity = rayOpacity * (0.55 + 0.45 * Math.sin(t * 23 + i * 2.1));
      m.visible = true;
    }

    // sparks streaming along beam / from core
    if (T > CHARGE_END && T < FIRE_END + 0.1) {
      this._spawnAcc += dt;
      if (this._spawnAcc > 0.035) {
        this._spawnAcc = 0;
        const p = originV.clone().addScaledVector(dir, 0.2 + Math.random() * 2.5);
        this.bursts.spawn({
          position: p, count: 5, colors: [0xcaf4ff, 0x74d8ff, 0xffffff],
          speed: [0.2, 1.2], size: [0.025, 0.075], life: [0.3, 0.8], gravity: 0.1, drag: 2.4,
          radius: 0.22, dir: dir.clone().multiplyScalar(0.6),
        });
      }
    }
    if (T < CHARGE_END && Math.random() < dt * 26) {
      const ang = Math.random() * Math.PI * 2, rad = 0.55 + Math.random() * 0.75;
      const p = new THREE.Vector3(originV.x + Math.cos(ang) * rad, originV.y + (Math.random() - 0.3) * 0.8, originV.z + Math.sin(ang) * rad);
      const to = originV.clone().sub(p).normalize().multiplyScalar(0.9);
      this.bursts.spawn({ position: p, count: 2, colors: [0xbef2ff, 0x6fd8ff], speed: [0.05, 0.3], size: [0.025, 0.06], life: [0.35, 0.7], gravity: 0, drag: 0.4, radius: 0.08, dir: to, spread: 0.25 });
    }
    return true;
  }
}

function clamp01(v) { return Math.max(0, Math.min(1, v)); }
