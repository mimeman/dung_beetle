// 5개 버전이 같이 쓰는 엔진: 렌더, 하늘·별, 쇠똥구리·경단 모델, 입력, 소리, UI, 밀기 물리.
import * as THREE from 'three';
export { THREE };

// ───────── 렌더 ─────────
export const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
export const scene = new THREE.Scene();
export const camera = new THREE.PerspectiveCamera(62, innerWidth / innerHeight, 0.05, 900);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });

export function setupWorld({ fog = 0x9a8aa0, near = 14, far = 50, top = 0x1a2048, low = 0xf0a070, light = 1.15 } = {}) {
  scene.fog = new THREE.Fog(fog, near, far);
  scene.add(new THREE.HemisphereLight(0xffe6cc, 0x403555, light));
  const sun = new THREE.DirectionalLight(0xffc89a, 1.3); sun.position.set(-6, 14, -4); scene.add(sun);
  const g = new THREE.SphereGeometry(600, 32, 16), c = [], T = new THREE.Color(top), L = new THREE.Color(low), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = Math.max(0, Math.min(1, (p.getY(i) / 600 + 0.05) / 0.6)); const col = L.clone().lerp(T, t); c.push(col.r, col.g, col.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
  const v = []; for (let i = 0; i < 500; i++) { const q = dome(Math.random() * 6.28, 0.15 + Math.random() * 1.3, 450); v.push(q.x, q.y, q.z); }
  const sg = new THREE.BufferGeometry(); sg.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  const sp = new THREE.Points(sg, new THREE.PointsMaterial({ color: 0xdde4ff, size: 1.5, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.6 })); sp.frustumCulled = false; scene.add(sp);
  scene.add(starPts, starLine);
}
export const dome = (az, el, R = 420) => new THREE.Vector3(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, Math.cos(az) * Math.cos(el) * R);

// 넘어질 때마다 생기는 별 (모든 버전 공통 메시지)
const starGeo = new THREE.BufferGeometry(); starGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(900), 3)); starGeo.setDrawRange(0, 0);
const starMat = new THREE.PointsMaterial({ color: 0xffd27a, size: 5, sizeAttenuation: false, fog: false });
const starPts = new THREE.Points(starGeo, starMat); starPts.frustumCulled = false;
const starLine = new THREE.Line(starGeo, new THREE.LineBasicMaterial({ color: 0xffd27a, fog: false, transparent: true, opacity: 0 })); starLine.frustumCulled = false;
export const stars = { n: 0 };
export function addStar() { if (stars.n >= 300) return; const i = stars.n, q = dome(-0.7 + (i % 9) * 0.17 + Math.random() * 0.06, 0.28 + Math.floor(i / 9) * 0.08 + (i % 2) * 0.04, 400); starGeo.attributes.position.setXYZ(i, q.x, q.y, q.z); starGeo.attributes.position.needsUpdate = true; stars.n++; starGeo.setDrawRange(0, stars.n); }
export function starsEnding(k) { starLine.material.opacity = Math.min(0.8, k); starMat.size = 5 + 4 * Math.min(1, k); }

// ───────── 지형 ─────────
export function makeTerrain(H, { w = 22, l = 120, z0 = -10, seg = 0.5, color = () => 0x7a8a4a } = {}) {
  const g = new THREE.PlaneGeometry(w, l, Math.round(w / seg), Math.round(l / seg)); g.rotateX(-Math.PI / 2); g.translate(0, 0, z0 + l / 2);
  const p = g.attributes.position, c = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i); p.setY(i, H(x, z)); const col = new THREE.Color(color(x, z)).multiplyScalar(0.88 + 0.12 * Math.sin(i * 12.99)); c.push(col.r, col.g, col.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })); scene.add(m); return m;
}
export const gradOf = H => (x, z) => { const e = 0.12; return [(H(x + e, z) - H(x - e, z)) / (2 * e), (H(x, z + e) - H(x, z - e)) / (2 * e)]; };
export function blob(s) { const m = new THREE.Mesh(new THREE.CircleGeometry(s, 18), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; }
export function mesh(geo, color, opts = {}) { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color, flatShading: true, ...opts })); scene.add(m); return m; }

// ───────── 쇠똥구리 ─────────
export function makeBeetle(color = 0x27304a) {
  const g = new THREE.Group(), body = new THREE.Group(); g.add(body); scene.add(g);
  const shell = new THREE.MeshLambertMaterial({ color, flatShading: true }), legM = new THREE.MeshLambertMaterial({ color: 0x1a1a22 });
  const b = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), shell); b.scale.set(0.26, 0.16, 0.34); b.position.y = 0.2; body.add(b);
  const h = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), shell); h.scale.set(0.15, 0.08, 0.1); h.position.set(0, 0.17, 0.36); body.add(h);
  const legs = []; for (let i = 0; i < 6; i++) { const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), pv = new THREE.Group(); pv.position.set(side * 0.18, 0.15, 0.18 - row * 0.18); body.add(pv); const l = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.03), legM); l.position.x = side * 0.14; l.rotation.z = side * -0.5; pv.add(l); legs.push({ pv, side, row }); }
  const shadow = blob(0.35);
  const bug = { x: 0, z: 0, y: 0, vy: 0, yaw: 0, grounded: true, attached: false, attachT: 0, stun: 0, pushDir: [0, 1], legT: 0, airV: [0, 0], g, body, shadow };
  bug.draw = (dt, ground, walking) => {
    g.position.set(bug.x, bug.y, bug.z);
    const yaw = bug.attached ? bug.yaw + Math.PI : bug.yaw; g.rotation.y += ((yaw - g.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, 12 * dt);
    body.rotation.x += ((bug.attached ? 0.9 : 0) - body.rotation.x) * Math.min(1, 8 * dt); body.position.y = bug.attached ? 0.1 : 0;
    body.rotation.z = bug.stun > 0 ? Math.sin(bug.stun * 16) * Math.min(1, bug.stun) : body.rotation.z * 0.8;
    bug.legT += dt * (walking || bug.attached ? 16 : 0);
    legs.forEach((l, i) => { const ph = bug.legT + (i % 2 ? 0 : Math.PI) + l.row * 2.1; l.pv.rotation.y = Math.sin(ph) * 0.5; l.pv.rotation.z = Math.max(0, Math.cos(ph)) * 0.3 * l.side; });
    shadow.position.set(bug.x, ground + 0.035, bug.z); shadow.visible = ground > -50;
  };
  return bug;
}

// ───────── 경단 ─────────
export function makeBall(r = 0.5, color = 0x7a5534) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color, flatShading: true })); scene.add(m);
  const shadow = blob(1);
  const ball = { x: 0, z: 0, y: 0, vx: 0, vz: 0, r, mesh: m, shadow };
  ball.draw = (dt, ground) => {
    m.scale.setScalar(ball.r); m.position.set(ball.x, ball.y, ball.z);
    const sp = Math.hypot(ball.vx, ball.vz); if (sp > 1e-3) m.rotateOnWorldAxis(new THREE.Vector3(ball.vz, 0, -ball.vx).normalize(), sp * dt / ball.r);
    shadow.position.set(ball.x, ground + 0.03, ball.z); shadow.scale.setScalar(ball.r); shadow.visible = ground > -50;
  };
  return ball;
}

// 밀기: 경단 쪽으로 걸으면 붙고, 붙은 동안 경단 뒤를 따라간다. 반환값 = 경단에 줄 가속도.
export function pushStep(bug, ball, mx, mz, dt, { force = 7, mass = 1, ag = [0, 0], grip = 1e9, onSlip } = {}) {
  const moving = Math.hypot(mx, mz) > 0.1;
  const dB = Math.hypot(bug.x - ball.x, bug.z - ball.z), tx = (ball.x - bug.x) / (dB || 1), tz = (ball.z - bug.z) / (dB || 1);
  const toward = moving && (mx * tx + mz * tz) > 0.3 && dB < ball.r + 0.65;
  if (toward && bug.stun <= 0) { bug.attached = true; bug.attachT = 0.3; bug.pushDir = [mx, mz]; }
  else if (bug.attached) { bug.attachT -= dt; if ((moving && mx * tx + mz * tz < 0) || dB > ball.r + 1) bug.attached = false; if (!moving && dB < ball.r + 0.8) bug.attachT = 0.3; }
  let [ax, az] = ag; const agl = Math.hypot(ax, az);
  if (bug.attached) {
    if (agl > grip) { bug.attached = false; bug.stun = 0.9; bug.vy = 2.6; bug.grounded = false; bug.airV = [-bug.pushDir[0] * 1.6, -bug.pushDir[1] * 1.6]; onSlip && onSlip(); }
    else if (moving) { let nx = mx * force / mass + ax, nz = mz * force / mass + az; const al = nx * mx + nz * mz; if (al < 0) { nx -= al * mx; nz -= al * mz; } ax = nx; az = nz; }
    else { ax = 0; az = 0; ball.vx *= 1 - Math.min(1, 6 * dt); ball.vz *= 1 - Math.min(1, 6 * dt); }
  }
  return [ax, az];
}
export function followBall(bug, ball, dt, H) {
  if (bug.attached) { const d = bug.pushDir; const x2 = ball.x - d[0] * (ball.r + 0.38), z2 = ball.z - d[1] * (ball.r + 0.38); bug.x += (x2 - bug.x) * Math.min(1, 12 * dt); bug.z += (z2 - bug.z) * Math.min(1, 12 * dt); bug.y = H(bug.x, bug.z); bug.yaw = Math.atan2(d[0], d[1]); }
  else { const dx = bug.x - ball.x, dz = bug.z - ball.z, d = Math.hypot(dx, dz), mn = ball.r + 0.32; if (d < mn && d > 1e-4 && bug.y < ball.y + ball.r * 0.5) { bug.x = ball.x + dx / d * mn; bug.z = ball.z + dz / d * mn; } }
}
export function walkStep(bug, mx, mz, dt, H, speed = 3.4, canStep = () => true) {
  if (bug.attached) return;
  if (bug.grounded && bug.stun <= 0 && Math.hypot(mx, mz) > 0.1) { bug.yaw = Math.atan2(mx, mz); const nx = bug.x + mx * speed * dt, nz = bug.z + mz * speed * dt; if (H(nx, nz) <= bug.y + 0.35 && canStep(nx, nz)) { bug.x = nx; bug.z = nz; } }
  if (bug.grounded) bug.y = H(bug.x, bug.z);
  else { bug.vy -= 12 * dt; bug.y += bug.vy * dt; const nx = bug.x + bug.airV[0] * dt, nz = bug.z + bug.airV[1] * dt; if (H(nx, nz) <= bug.y) { bug.x = nx; bug.z = nz; } if (bug.y <= H(bug.x, bug.z)) { bug.y = H(bug.x, bug.z); bug.grounded = true; bug.vy = 0; } }
  bug.stun = Math.max(0, bug.stun - dt);
}
export function ballStep(ball, ax, az, dt, H, { damp = 0.5, cap = 10 } = {}) {
  for (let s = 0; s < 3; s++) { const sd = dt / 3; ball.vx += ax * sd; ball.vz += az * sd; ball.vx *= 1 - damp * sd; ball.vz *= 1 - damp * sd; const sp = Math.hypot(ball.vx, ball.vz); if (sp > cap) { ball.vx *= cap / sp; ball.vz *= cap / sp; } ball.x += ball.vx * sd; ball.z += ball.vz * sd; }
  ball.y = H(ball.x, ball.z) + ball.r;
}
export function slopeAccel(grad, x, z, G = 7) { const [gx, gz] = grad(x, z), g2 = gx * gx + gz * gz; return [-G * gx / (1 + g2), -G * gz / (1 + g2)]; }

// ───────── 입력 ─────────
export const keys = {}; export let pressed = {};
export const clearPressed = () => { for (const k in pressed) delete pressed[k]; };
addEventListener('keydown', e => { if (!keys[e.code]) pressed[e.code] = true; keys[e.code] = true; if (['Space', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', e => keys[e.code] = false);
export const press = (c, d) => { if (d && !keys[c]) pressed[c] = true; keys[c] = d; };
// 카메라 기준 아님: 모든 버전이 +z가 앞. A = +x(화면 왼쪽)
export function wasd(up = 'KeyW', down = 'KeyS', left = 'KeyA', right = 'KeyD') { let x = 0, z = 0; if (keys[up]) z++; if (keys[down]) z--; if (keys[left]) x++; if (keys[right]) x--; const l = Math.hypot(x, z); return l ? [x / l, z / l] : [0, 0]; }

// ───────── 소리 ─────────
let ac = null;
addEventListener('keydown', () => { if (!ac) { try { ac = new AudioContext(); } catch { } } }, { once: true });
export function snd(f, dur, type = 'sine', vol = 0.15, f2 = f) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur); }
export function noise(dur, vol = 0.2, freq = 800) { if (!ac) return; const n = ac.createBuffer(1, Math.max(1, ac.sampleRate * dur), ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(ac.destination); s.start(); }
export const SFX = {
  pick: (p = 0) => snd(600 + p * 40, 0.07, 'sine', 0.12, 1100 + p * 60),
  hit: () => { noise(0.18, 0.35, 1400); snd(220, 0.1, 'square', 0.08, 110); },
  good: () => { snd(330, 0.08, 'triangle', 0.15); setTimeout(() => snd(495, 0.12, 'triangle', 0.15), 70); },
  fall: () => snd(600, 0.7, 'sawtooth', 0.08, 80),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => snd(f, 0.25, 'triangle', 0.14), i * 90)),
  warn: () => { snd(900, 0.15, 'square', 0.06); setTimeout(() => snd(900, 0.15, 'square', 0.06), 220); },
  thump: () => { snd(140, 0.18, 'triangle', 0.3, 60); noise(0.12, 0.15, 500); },
};

// ───────── UI ─────────
const $ = id => document.getElementById(id);
let popT = 0, bannerT = 0;
export function pop(t, color = '#fff', sec = 1.2) { const e = $('pop'); e.innerHTML = t; e.style.color = color; e.style.opacity = 1; e.style.transform = 'translate(-50%,-50%) scale(1.25)'; setTimeout(() => e.style.transform = 'translate(-50%,-50%) scale(1)', 80); popT = sec; }
export function banner(html, sec = 3) { $('banner').innerHTML = html; $('banner').style.opacity = 1; bannerT = sec; }
export function hud(html) { $('hud').innerHTML = html; }
export function help(html) { $('help').innerHTML = html; }
export function result(html) { $('result').innerHTML = html; $('result').style.opacity = html ? 1 : 0; }
export const FALL_LINES = ['괜찮아, 다시!', '넘어진 자리에 별 하나', '한 번 더!', '아직 안 끝났어', '조금 쉬었다 가도 돼'];
export function uiTick(dt) { if (popT > 0 && (popT -= dt) <= 0) $('pop').style.opacity = 0; if (bannerT > 0 && (bannerT -= dt) <= 0) $('banner').style.opacity = 0; }
export function ending(lines, extra) { SFX.win(); lines.forEach((t, i) => setTimeout(() => pop(t, '#fff', 3.2), 1200 + i * 3300)); if (extra) setTimeout(() => result(extra + '<br><small>Enter 다시 · M 메뉴</small>'), 1200 + lines.length * 3300); }

// ───────── 카메라 · 루프 ─────────
export const cam = { pos: new THREE.Vector3(0, 3, -5), look: new THREE.Vector3(), shake: 0 };
export function camFollow(dt, target, { back = 5, up = 2.2, ahead = 5, lookUp = 0.6, yaw = 0, k = 6 } = {}) {
  const want = new THREE.Vector3(target.x - Math.sin(yaw) * back, target.y + up, target.z - Math.cos(yaw) * back);
  cam.pos.lerp(want, Math.min(1, dt * k)); cam.look.lerp(new THREE.Vector3(target.x + Math.sin(yaw) * ahead, target.y + lookUp, target.z + Math.cos(yaw) * ahead), Math.min(1, dt * (k + 2)));
}
export function render() {
  camera.position.copy(cam.pos);
  if (cam.shake > 0) { camera.position.x += (Math.random() - 0.5) * cam.shake * 0.5; camera.position.y += (Math.random() - 0.5) * cam.shake * 0.5; cam.shake = Math.max(0, cam.shake - 0.025); }
  camera.lookAt(cam.look); renderer.render(scene, camera);
}
export function run(step) { let last = performance.now(); const loop = now => { const dt = Math.min(0.05, (now - last) / 1000); last = now; step(dt); clearPressed(); uiTick(dt); render(); requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
// 파티클
const parts = [];
export function burst(x, y, z, n, color = 0x8a6a4a, spd = 3) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.05 + Math.random() * 0.05), new THREE.MeshBasicMaterial({ color })); m.position.set(x, y, z); m.userData = { v: [(Math.random() - 0.5) * spd, 1 + Math.random() * spd, (Math.random() - 0.5) * spd], t: 0.8 }; scene.add(m); parts.push(m); } }
export function partsTick(dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i], u = p.userData; u.v[1] -= 9 * dt; p.position.x += u.v[0] * dt; p.position.y += u.v[1] * dt; p.position.z += u.v[2] * dt; p.rotation.x += dt * 8; if ((u.t -= dt) < 0) { scene.remove(p); parts.splice(i, 1); } } }
