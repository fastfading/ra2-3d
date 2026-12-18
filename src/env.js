// Dusk desert diorama atmosphere: procedural sky shader, stars, distant ridges,
// PMREM environment reflections and the key / rim light rig.
import * as THREE from 'three';

const SKY_VERT = /* glsl */`
  varying vec3 vDir;
  void main() {
    vec4 wp = modelMatrix * vec4(position, 1.0);
    vDir = normalize(wp.xyz);
    gl_Position = projectionMatrix * viewMatrix * wp;
  }
`;

const SKY_FRAG = /* glsl */`
  precision highp float;
  varying vec3 vDir;
  uniform float uTime;
  uniform vec3 uSunDir;
  uniform vec3 uTop;
  uniform vec3 uMid;
  uniform vec3 uHorizon;
  uniform vec3 uSun;

  float hash21(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
  float hash31(vec3 p) { p = fract(p * vec3(443.897, 441.423, 437.195)); p += dot(p, p.yzx + 19.19); return fract((p.x + p.y) * p.z); }
  float noise(vec2 p) {
    vec2 i = floor(p), f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(hash21(i), hash21(i + vec2(1,0)), f.x), mix(hash21(i + vec2(0,1)), hash21(i + vec2(1,1)), f.x), f.y);
  }
  float fbm(vec2 p) {
    float v = 0.0, a = 0.5;
    for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
    return v;
  }

  void main() {
    vec3 d = normalize(vDir);
    float h = clamp(d.y, -0.08, 1.0);
    // base gradient
    vec3 col = mix(uHorizon, uMid, smoothstep(0.0, 0.22, h));
    col = mix(col, uTop, smoothstep(0.16, 0.72, h));
    // below horizon fades into dusty dark ground haze
    col = mix(col, vec3(0.045, 0.04, 0.07), smoothstep(0.015, -0.08, d.y));

    // sunset direction & glow
    vec3 sunDir = normalize(uSunDir);
    float sd = max(dot(d, sunDir), 0.0);
    float lowGlow = pow(sd, 3.0) * (1.0 - smoothstep(0.0, 0.5, h));
    col += uSun * (pow(sd, 9.0) * 0.42 + pow(sd, 42.0) * 0.6) * (0.35 + 0.65 * (1.0 - smoothstep(0.0, 0.55, h)));
    col += vec3(1.0, 0.52, 0.22) * lowGlow * 0.44;
    col += vec3(1.0, 0.82, 0.58) * smoothstep(0.99945, 0.99988, sd) * 1.7;

    // atmospheric cloud bands
    if (d.y > -0.02) {
      vec2 uv = d.xz / (d.y + 0.22);
      float n = fbm(uv * 0.85 + vec2(uTime * 0.012, 0.0));
      float n2 = fbm(uv * 2.4 - vec2(uTime * 0.02, 4.0));
      float cloud = smoothstep(0.47, 0.78, n * 0.72 + n2 * 0.34);
      cloud *= smoothstep(-0.02, 0.12, d.y) * (1.0 - smoothstep(0.38, 0.74, d.y));
      vec3 cCol = mix(vec3(0.20, 0.15, 0.33), vec3(0.92, 0.46, 0.34), pow(sd, 1.5) * 0.9 + 0.15 * (1.0 - h));
      cCol += vec3(1.0, 0.62, 0.36) * pow(sd, 6.0) * 0.45;
      col = mix(col, cCol, cloud * 0.62);
    }

    // stars
    vec3 sDir = d * 210.0;
    vec3 cell = floor(sDir);
    float rnd = hash31(cell);
    float star = smoothstep(0.9972, 1.0, rnd);
    vec3 fp = fract(sDir) - 0.5;
    float dist = length(fp);
    star *= smoothstep(0.32, 0.02, dist);
    float tw = 0.55 + 0.45 * sin(uTime * (1.2 + rnd * 3.0) + rnd * 40.0);
    col += vec3(0.72, 0.84, 1.0) * star * tw * 1.1 * smoothstep(0.12, 0.5, d.y);

    // subtle dithering to prevent banding
    float dn = (hash21(gl_FragCoord.xy + uTime) - 0.5) / 255.0;
    gl_FragColor = vec4(col + dn, 1.0);
  }
`;

function buildSky(scene) {
  const sunDir = new THREE.Vector3(-0.58, 0.085, -0.81).normalize();
  const uni = {
    uTime: { value: 0 },
    uSunDir: { value: sunDir },
    uTop: { value: new THREE.Color(0x070b22) },
    uMid: { value: new THREE.Color(0x2a1e4e) },
    uHorizon: { value: new THREE.Color(0xc85a3a) },
    uSun: { value: new THREE.Color(0xff7a38) },
  };
  const mat = new THREE.ShaderMaterial({
    uniforms: uni, vertexShader: SKY_VERT, fragmentShader: SKY_FRAG,
    side: THREE.BackSide, depthWrite: false, fog: false,
  });
  const dome = new THREE.Mesh(new THREE.SphereGeometry(140, 48, 32), mat);
  dome.frustumCulled = false;
  dome.renderOrder = -10;
  scene.add(dome);
  return { uni, sunDir };
}

function buildStarsAndRidges(scene) {
  // far star points (extra crisp sparkle on top of shader stars)
  const r = (() => { let s = 1337; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
  const N = 420;
  const pos = new Float32Array(N * 3);
  for (let i = 0; i < N; i++) {
    const az = r() * Math.PI * 2, el = 0.12 + Math.pow(r(), 0.8) * 1.15;
    const rad = 120;
    pos[i * 3] = Math.cos(az) * Math.cos(el) * rad;
    pos[i * 3 + 1] = Math.sin(el) * rad;
    pos[i * 3 + 2] = Math.sin(az) * Math.cos(el) * rad;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  const stars = new THREE.Points(g, new THREE.PointsMaterial({
    color: 0xdbe8ff, size: 0.62, sizeAttenuation: true, transparent: true, opacity: 0.75,
    depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
  }));
  scene.add(stars);

  // distant low-poly ridge silhouettes
  const makeRidge = (z, color, baseY, seed, count, spread, hMin, hMax) => {
    const rr = (() => { let s = seed; return () => ((s = (s * 1664525 + 1013904223) >>> 0) / 4294967296); })();
    const grp = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.96, metalness: 0.02, flatShading: true });
    for (let i = 0; i < count; i++) {
      const w = 5 + rr() * 10, h = hMin + rr() * (hMax - hMin);
      const geo = new THREE.ConeGeometry(w, h, 5 + ((rr() * 3) | 0), 1);
      geo.rotateY(rr() * Math.PI);
      const m = new THREE.Mesh(geo, mat);
      m.position.set(-spread + (i / (count - 1)) * spread * 2 + (rr() - 0.5) * 5, baseY + h * 0.5 - 0.4, z + (rr() - 0.5) * 8);
      m.scale.z = 0.5 + rr() * 0.5;
      grp.add(m);
    }
    scene.add(grp);
    return grp;
  };
  makeRidge(-112, 0x15132b, -2.5, 11, 20, 150, 7, 16);
  makeRidge(-84, 0x1d1938, -2.5, 23, 22, 118, 4.5, 10);
  makeRidge(-60, 0x262043, -2.5, 37, 24, 92, 2.2, 5.6);

  // dark desert floor
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(110, 64),
    new THREE.MeshStandardMaterial({ color: 0x1a1622, roughness: 0.94, metalness: 0.06, envMapIntensity: 0.35 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.46;
  floor.receiveShadow = true;
  scene.add(floor);
}

function buildEnvMap(renderer) {
  // procedural HDR studio-dusk environment for chrome / crystals / clearcoat paint
  const envScene = new THREE.Scene();
  const domeMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uTop: { value: new THREE.Color(0.045, 0.075, 0.20) },
      uMid: { value: new THREE.Color(0.24, 0.17, 0.32) },
      uHorizon: { value: new THREE.Color(0.80, 0.38, 0.19) },
    },
    vertexShader: `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec3 vD; uniform vec3 uTop, uMid, uHorizon;
      void main(){
        float h = clamp(vD.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 c = mix(uHorizon, uMid, smoothstep(0.45, 0.62, h));
        c = mix(c, uTop, smoothstep(0.6, 0.95, h));
        // warm sunset lobe
        float sun = max(dot(normalize(vD), normalize(vec3(-0.58, 0.1, -0.81))), 0.0);
        c += vec3(1.9, 0.95, 0.42) * pow(sun, 14.0);
        c += vec3(3.6, 2.1, 1.0) * pow(sun, 90.0);
        c = mix(c, vec3(0.05, 0.045, 0.07), smoothstep(0.42, 0.3, h));
        gl_FragColor = vec4(c, 1.0);
      }`,
  });
  envScene.add(new THREE.Mesh(new THREE.SphereGeometry(30, 32, 20), domeMat));

  const panel = (w, h, color, pos, lookAt = [0, 0, 0]) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color, side: THREE.DoubleSide }));
    m.position.set(...pos);
    m.lookAt(...lookAt);
    envScene.add(m);
  };
  const HDR = (r, g, b) => new THREE.Color().setRGB(r, g, b);
  // big soft key panel front-left / top, cool fill on right, sunset strip back-left, magenta accent
  panel(12, 7, HDR(2.5, 2.0, 1.55), [-8, 8, 8]);
  panel(9, 10, HDR(0.65, 1.15, 2.7), [11, 5, 5]);
  panel(8, 4, HDR(0.8, 1.45, 3.0), [6, 3, -11]);
  panel(10, 3.5, HDR(3.0, 1.25, 0.5), [-9, 2.5, -10]);
  panel(4, 6, HDR(1.7, 0.6, 1.6), [9, 7, -8]);
  panel(10, 10, HDR(0.28, 0.31, 0.42), [13, 0, 0]);
  panel(5, 3, HDR(0.65, 2.0, 2.8), [-4, 4, 12]);
  panel(20, 6, HDR(0.35, 0.16, 0.09), [-16, 1.5, 2]);
  // small dark ground plane so reflections have a horizon
  const ground = new THREE.Mesh(new THREE.CircleGeometry(30, 32), new THREE.MeshBasicMaterial({ color: 0x0a0a12 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = -3; envScene.add(ground);

  const pmrem = new THREE.PMREMGenerator(renderer);
  pmrem.compileEquirectangularShader();
  const rt = pmrem.fromScene(envScene, 0.035);
  pmrem.dispose();
  envScene.traverse((o) => { if (o.geometry) o.geometry.dispose(); if (o.material) o.material.dispose(); });
  return rt.texture;
}

export function buildEnvironment(renderer, scene) {
  scene.fog = new THREE.FogExp2(0x221b36, 0.0105);
  const sky = buildSky(scene);
  buildStarsAndRidges(scene);
  const envMap = buildEnvMap(renderer);
  scene.environment = envMap;
  scene.environmentIntensity = 0.72;

  // lights
  const hemi = new THREE.HemisphereLight(0x7f8fff, 0x2e1d1a, 0.32);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xffd2a6, 1.85);
  key.position.set(-5.2, 8.8, 7.8);
  key.target.position.set(0.2, 1.25, 0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.camera.left = -6.5; key.shadow.camera.right = 6.5;
  key.shadow.camera.top = 7.5; key.shadow.camera.bottom = -2.5;
  key.shadow.camera.near = 1; key.shadow.camera.far = 28;
  key.shadow.bias = -0.0004; key.shadow.normalBias = 0.035; key.shadow.radius = 4;
  scene.add(key, key.target);

  const rim = new THREE.DirectionalLight(0x78a8ff, 1.25);
  rim.position.set(6.6, 6.2, -7.4);
  rim.target.position.set(0, 1.6, 0);
  scene.add(rim, rim.target);

  const sunset = new THREE.DirectionalLight(0xff6e35, 0.85);
  sunset.position.set(-7.8, 2.4, -5.2);
  sunset.target.position.set(0, 1.3, 0);
  scene.add(sunset, sunset.target);

  const frontFill = new THREE.DirectionalLight(0x91b6ff, 0.28);
  frontFill.position.set(2.5, 2.5, 9);
  scene.add(frontFill);

  return {
    envMap, hemi, key, rim, sunset, frontFill, sunDir: sky.sunDir,
    update(t) { sky.uni.uTime.value = t; },
  };
}
