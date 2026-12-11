// 쇠똥구리 재미 검증 프로토타입 — 회색 박스. 기능 토글로 버전 비교.
import * as THREE from 'three';

// ───────── 설정 · 프리셋 ─────────
const cfg = { rollback: true, sizeMatters: true, grassBlocks: true, fallStars: true, pushF: 6, holdH: 5, slopeG: 7 };
const PRESETS = {
  '기존 기획': { rollback: false, sizeMatters: false, grassBlocks: false, fallStars: false },
  'B 놓치면 굴러간다': { rollback: true, sizeMatters: true, grassBlocks: false, fallStars: true },
  'C 크기 = 도구': { rollback: false, sizeMatters: true, grassBlocks: true, fallStars: false },
  '추천 (전부)': { rollback: true, sizeMatters: true, grassBlocks: true, fallStars: true },
};

// ───────── 지형 ─────────
// z 방향으로 올라가는 길. [z, 높이] 꺾은선을 부드럽게.
const PROF = [[-10, 0], [15, 0], [30, 3], [37, 3], [44, 5.45], [46, 5.45], [52, 7.55], [58, 7.55], [72, 10.35], [90, 10.35]];
function profRaw(z) {
  for (let i = 0; i < PROF.length - 1; i++) {
    const [z0, h0] = PROF[i], [z1, h1] = PROF[i + 1];
    if (z <= z1) return h0 + (h1 - h0) * Math.max(0, (z - z0) / (z1 - z0));
  }
  return PROF[PROF.length - 1][1];
}
const profTab = []; for (let i = 0; i <= 2000; i++) { const z = -10 + i * 0.05; let s = 0; for (let k = -4; k <= 4; k++) s += profRaw(z + k * 0.15); profTab.push(s / 9); }
const prof = z => profTab[Math.max(0, Math.min(2000, Math.round((z + 10) / 0.05)))];
const SIDE = { x0: 3.6, x1: 6.5, z0: 53, z1: 57.5, h: 2.0 }; // 경단을 발판 삼아 올라가는 옆 턱
const inRect = (x, z, r) => x >= r.x0 && x <= r.x1 && z >= r.z0 && z <= r.z1;
function H(x, z) {
  let h = prof(z) + 0.07 * Math.sin(x * 1.7 + z * 0.3) * Math.cos(z * 1.1);
  const ax = Math.abs(x); if (ax > 6) h += (ax - 6) * 2.2;
  if (inRect(x, z, SIDE)) h += SIDE.h;
  return h;
}
function grad(x, z) { const e = 0.12; return [(H(x + e, z) - H(x - e, z)) / (2 * e), (H(x, z + e) - H(x, z - e)) / (2 * e)]; }

const THORNS = { x0: -5.6, x1: -2.4, z0: 31, z1: 36.2 };
const GRASS = [{ x0: -6, x1: 6, z0: 30.5, z1: 37, h: 1.8, view: 1 }, { x0: -6, x1: 3.4, z0: 52.2, z1: 58, h: 1.8, view: 2 }];
const CHECKPOINTS = [2, 33, 45, 55, 62];
const DUNG = [[-2, 5], [1.5, 6.5], [3, 9], [-1, 10.5], [0.5, 12.5], [-3, 12], [2.5, 13.5], [-0.5, 8], [0, 53.5], [-2, 54.5], [1.5, 55], [-1, 56.5], [2, 57], [-3, 57.2]];

// ───────── 렌더 기본 ─────────
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight);
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
const FOG = new THREE.Color(0x8a7a9a);
scene.fog = new THREE.Fog(FOG, 9, 32);
const camera = new THREE.PerspectiveCamera(60, innerWidth / innerHeight, 0.05, 600);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
scene.add(new THREE.HemisphereLight(0xffe2c4, 0x3a3050, 1.1));
const sun = new THREE.DirectionalLight(0xffc89a, 1.4); sun.position.set(-8, 14, -6); scene.add(sun);

// 하늘: 아래 노을 → 위 남색
{
  const g = new THREE.SphereGeometry(400, 32, 16), c = [], top = new THREE.Color(0x141a3c), mid = new THREE.Color(0x4a3a6a), low = new THREE.Color(0xe89a6a);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) { const t = p.getY(i) / 400; const col = t > 0.15 ? mid.clone().lerp(top, Math.min(1, (t - 0.15) / 0.5)) : low.clone().lerp(mid, Math.max(0, (t + 0.05) / 0.2)); c.push(col.r, col.g, col.b); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3));
  scene.add(new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false })));
}
function domePoint(az, el, R = 300) { return new THREE.Vector3(Math.sin(az) * Math.cos(el) * R, Math.sin(el) * R, Math.cos(az) * Math.cos(el) * R); }
{ // 배경 별
  const v = []; for (let i = 0; i < 500; i++) { const p = domePoint(Math.random() * 6.28, 0.12 + Math.random() * 1.4); v.push(p.x, p.y, p.z); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3));
  scene.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xdde4ff, size: 1.6, sizeAttenuation: false, fog: false, transparent: true, opacity: 0.7 })));
}
// 길을 알려주는 별자리 (꼭대기 쪽 +z 하늘)
const constel = new THREE.Group(); scene.add(constel);
{
  const pts = [[0.05, 0.5], [0.0, 0.62], [-0.06, 0.74], [0.02, 0.86], [-0.03, 0.98], [0.0, 1.12]].map(([a, e]) => domePoint(a, e, 290));
  const g = new THREE.BufferGeometry().setFromPoints(pts);
  constel.add(new THREE.Points(g, new THREE.PointsMaterial({ color: 0xfff2b0, size: 7, sizeAttenuation: false, fog: false, transparent: true, opacity: 0 })));
  constel.add(new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xfff2b0, fog: false, transparent: true, opacity: 0 })));
}
// 넘어질 때마다 생기는 별
const fallStarGeo = new THREE.BufferGeometry(); fallStarGeo.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array(300), 3)); fallStarGeo.setDrawRange(0, 0);
const fallStarMat = new THREE.PointsMaterial({ color: 0xffd27a, size: 5, sizeAttenuation: false, fog: false, transparent: true, opacity: 1 });
{ const fp = new THREE.Points(fallStarGeo, fallStarMat); fp.frustumCulled = false; scene.add(fp); }
const fallLineGeo = new THREE.BufferGeometry(); fallLineGeo.setAttribute('position', fallStarGeo.attributes.position); fallLineGeo.setDrawRange(0, 0);
const fallLine = new THREE.Line(fallLineGeo, new THREE.LineBasicMaterial({ color: 0xffd27a, fog: false, transparent: true, opacity: 0 })); fallLine.frustumCulled = false; scene.add(fallLine);
let fallCount = 0;
function addFallStar() {
  const a = fallStarGeo.attributes.position, i = fallCount; if (i >= 100) return;
  const p = domePoint(-0.6 + (i % 7) * 0.2 + Math.random() * 0.08, 0.3 + Math.floor(i / 7) * 0.1 + Math.random() * 0.08 + (i % 2) * 0.05, 280);
  a.setXYZ(i, p.x, p.y, p.z); a.needsUpdate = true; fallCount++; fallStarGeo.setDrawRange(0, fallCount);
}

// 지형 메시 (로우폴리 플랫 셰이딩)
{
  const g = new THREE.PlaneGeometry(26, 100, 52, 200); g.rotateX(-Math.PI / 2); g.translate(0, 0, 40);
  const p = g.attributes.position, c = [];
  const grass = new THREE.Color(0x6f9a4a), dirt = new THREE.Color(0x8a6a4a), rock = new THREE.Color(0x7a7280), thorn = new THREE.Color(0x6a4a5a);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), h = H(x, z); p.setY(i, h);
    const [gx, gz] = grad(x, z), s = Math.hypot(gx, gz);
    let col = s > 0.9 ? rock : s > 0.25 ? dirt.clone().lerp(grass, 0.35) : grass.clone().lerp(dirt, Math.min(1, s * 2));
    if (inRect(x, z, THORNS)) col = thorn; if (inRect(x, z, SIDE)) col = rock.clone().lerp(grass, 0.5);
    col = col.clone().multiplyScalar(0.9 + 0.1 * Math.sin(i * 12.9898));
    c.push(col.r, col.g, col.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals();
  scene.add(new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true })));
}
// 가시덤불
{
  const g = new THREE.ConeGeometry(0.08, 0.6, 4), m = new THREE.MeshLambertMaterial({ color: 0x4a2a3a, flatShading: true });
  const im = new THREE.InstancedMesh(g, m, 160), d = new THREE.Object3D();
  for (let i = 0; i < 160; i++) { const x = THORNS.x0 + Math.random() * (THORNS.x1 - THORNS.x0), z = THORNS.z0 + Math.random() * (THORNS.z1 - THORNS.z0); d.position.set(x, H(x, z) + 0.2, z); d.rotation.set((Math.random() - 0.5) * 1.2, 0, (Math.random() - 0.5) * 1.2); d.scale.setScalar(0.7 + Math.random() * 0.8); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
  scene.add(im);
}
// 키 큰 풀 (하늘을 가림)
{
  const g = new THREE.ConeGeometry(0.12, 1, 3); g.translate(0, 0.5, 0);
  const m = new THREE.MeshLambertMaterial({ color: 0x5f8f3a, flatShading: true }), d = new THREE.Object3D();
  for (const z of GRASS) {
    const n = 170, im = new THREE.InstancedMesh(g, m, n);
    for (let i = 0; i < n; i++) { const x = z.x0 + Math.random() * (z.x1 - z.x0), zz = z.z0 + Math.random() * (z.z1 - z.z0); d.position.set(x, H(x, zz), zz); d.rotation.set((Math.random() - 0.5) * 0.3, Math.random() * 3, (Math.random() - 0.5) * 0.3); d.scale.set(1, z.h * (0.75 + Math.random() * 0.4), 1); d.updateMatrix(); im.setMatrixAt(i, d.matrix); }
    scene.add(im);
  }
}
// 똥 조각
const dungMeshes = DUNG.map(([x, z]) => { const m = new THREE.Mesh(new THREE.IcosahedronGeometry(0.16, 0), new THREE.MeshLambertMaterial({ color: 0x6a4a2a, flatShading: true })); m.position.set(x, H(x, z) + 0.12, z); scene.add(m); return m; });
// 이야기 조각
const FRAGS = [
  { x: -3.5, z: 9, text: '그녀의 발자국.\n이 길을 먼저 굴러 올라간 누군가가 있다.' },
  { x: 5.2, z: 55.2, text: '바위에 새긴 글씨 —\n"넘어져도 괜찮아. 별은 도망가지 않아."' },
].map(f => { const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.22), new THREE.MeshBasicMaterial({ color: 0xffe27a })); m.position.set(f.x, H(f.x, f.z) + 0.5, f.z); scene.add(m); return { ...f, m, got: false }; });
// 별빛 길 (별을 읽으면 잠깐 보임)
const pathDots = new THREE.Group(); scene.add(pathDots);
function showPath(view) {
  pathDots.clear();
  const pts = view === 1 ? [[-1, 37], [0, 40], [0.5, 43], [0, 45], [0, 48], [0.3, 51], [0, 53]] : [[1.5, 54.5], [2.8, 55.2], [0, 58.5], [0, 62], [0, 66], [0, 69], [0, 72]];
  for (const [x, z] of pts) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.1, 6, 4), new THREE.MeshBasicMaterial({ color: 0xfff2b0, fog: false, transparent: true })); m.position.set(x, H(x, z) + 0.25 + (x > 3.5 && z > 60 && z < 66 ? 0 : 0), z); pathDots.add(m); }
  pathT = 25;
}
let pathT = 0;
// 그림자 원
const blob = (s) => { const m = new THREE.Mesh(new THREE.CircleGeometry(s, 16), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.28, depthWrite: false })); m.rotation.x = -Math.PI / 2; scene.add(m); return m; };

// ───────── 경단 ─────────
const ball = { x: 0, z: 3, vx: 0, vz: 0, r: 0.45, runaway: false, runStart: 0 };
const ballMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshLambertMaterial({ color: 0x7a5534, flatShading: true }));
scene.add(ballMesh); const ballBlob = blob(1);
const ballY = () => H(ball.x, ball.z) + ball.r;
const mass = () => cfg.sizeMatters ? (ball.r / 0.45) ** 2 : 1;

// ───────── 쇠똥구리 ─────────
const bug = { x: 0, z: 1.6, y: 0, vy: 0, yaw: 0, grounded: true, onBall: false, attached: false, attachT: 0, stun: 0, pushDir: [0, 1], legT: 0, lastCP: 0 };
const bugG = new THREE.Group(); scene.add(bugG); const bugBlob = blob(0.35);
const bugBody = new THREE.Group(); bugG.add(bugBody);
{
  const shell = new THREE.MeshLambertMaterial({ color: 0x27304a, flatShading: true }), leg = new THREE.MeshLambertMaterial({ color: 0x1a1a22 });
  const body = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 1), shell); body.scale.set(0.26, 0.16, 0.34); body.position.y = 0.2; bugBody.add(body);
  const head = new THREE.Mesh(new THREE.IcosahedronGeometry(1, 0), shell); head.scale.set(0.15, 0.08, 0.1); head.position.set(0, 0.17, 0.36); bugBody.add(head);
  bug.legs = [];
  for (let i = 0; i < 6; i++) {
    const side = i % 2 ? 1 : -1, row = Math.floor(i / 2), pivot = new THREE.Group();
    pivot.position.set(side * 0.18, 0.15, 0.18 - row * 0.18); bugBody.add(pivot);
    const l = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.03, 0.03), leg); l.position.x = side * 0.14; l.rotation.z = side * -0.5; pivot.add(l);
    bug.legs.push({ pivot, side, row });
  }
}

// ───────── 입력 ─────────
const keys = {}; let pressed = {};
addEventListener('keydown', e => { if (!keys[e.code]) pressed[e.code] = true; keys[e.code] = true; if (['Space', 'Tab'].includes(e.code)) e.preventDefault(); });
addEventListener('keyup', e => { keys[e.code] = false; });
let camYaw = 0, camPitchUser = 0, drag = false;
renderer.domElement.addEventListener('pointerdown', () => drag = true);
addEventListener('pointerup', () => drag = false);
addEventListener('pointermove', e => { if (drag) { camYaw -= e.movementX * 0.005; camPitchUser = Math.max(-0.3, Math.min(0.5, camPitchUser + e.movementY * 0.003)); } });
// 자동 조종 (녹화용): AP.target = [x,z] 이면 경단을 그쪽으로 민다
const AP = { target: null, move: null, look: false };
window.AP = AP;

// ───────── UI ─────────
const $ = id => document.getElementById(id);
let msgT = 0;
function say(t, sec = 4) { $('msg').textContent = t; $('msg').style.opacity = 1; msgT = sec; }
const FALL_LINES = ['괜찮아. 다시 밀면 돼.', '넘어진 자리에도 별이 하나 떴다.', '조금 쉬었다 가도 괜찮아.', '여기까지 온 것만으로도 대단해.', '별은 도망가지 않아.'];
let falls = 0;
function onFall(kind) {
  falls++;
  if (cfg.fallStars) { addFallStar(); say(FALL_LINES[(falls - 1) % FALL_LINES.length]); }
  else say(kind === 'slip' ? '경단을 놓쳤다.' : '경단이 굴러 내려갔다.');
}
window.G = {
  cfg, PRESETS, ball, bug, say,
  preset(name) { Object.assign(cfg, PRESETS[name]); syncPanel(); $('preset').textContent = name; },
  place(bx, bz, r, bugOffset = 1.2) { Object.assign(ball, { x: bx, z: bz, vx: 0, vz: 0, r, runaway: false }); Object.assign(bug, { x: bx, z: bz - r - bugOffset, vy: 0, onBall: false, attached: false, stun: 0, grounded: true }); bug.y = H(bug.x, bug.z); camYaw = 0; },
  caption(t) { $('cap').textContent = t; $('cap').style.opacity = t ? 1 : 0; },
  addFalls(n) { for (let i = 0; i < n; i++) { falls++; addFallStar(); } },
  state() { return { falls, ending, seen: { ...seenView }, ball: { ...ball }, bug: { x: bug.x, y: bug.y, z: bug.z, onBall: bug.onBall, attached: bug.attached } }; },
  key(code, down) { if (down && !keys[code]) pressed[code] = true; keys[code] = down; },
  setFlags(o) { Object.assign(cfg, o); syncPanel(); },
};
function syncPanel() { for (const k of ['rollback', 'sizeMatters', 'grassBlocks', 'fallStars']) $(k).checked = cfg[k]; for (const k of ['pushF', 'holdH', 'slopeG']) { $(k).value = cfg[k]; $(k + 'V').textContent = cfg[k]; } }
for (const name of Object.keys(PRESETS)) { const b = document.createElement('button'); b.textContent = name; b.onclick = () => { G.preset(name); restart(); b.blur(); }; $('presets').appendChild(b); }
for (const k of ['rollback', 'sizeMatters', 'grassBlocks', 'fallStars']) $(k).onchange = e => { cfg[k] = e.target.checked; $('preset').textContent = '직접 조정'; };
for (const k of ['pushF', 'holdH', 'slopeG']) $(k).oninput = e => { cfg[k] = +e.target.value; $(k + 'V').textContent = cfg[k]; };
syncPanel();
function restart() {
  G.place(0, 3, 0.45, 1.2); falls = 0; fallCount = 0; fallStarGeo.setDrawRange(0, 0); fallLineGeo.setDrawRange(0, 0);
  DUNG.forEach((_, i) => dungMeshes[i].visible = true); FRAGS.forEach(f => { f.got = false; f.m.visible = true; }); bug.lastCP = 0; ending = 0; pathT = 0;
}
window.G.restart = restart;

// ───────── 갱신 ─────────
let ending = 0, lookAmt = 0, revealT = 0, grassBlockT = 0, seenView = {};
function eye() { return bug.y + 0.35 - H(bug.x, bug.z); }
function grassAt(x, z) { return GRASS.find(g => inRect(x, z, g)); }

function step(dt) {
  // 입력 방향 (카메라 기준)
  let ix = 0, iz = 0;
  if (keys.KeyW) iz += 1; if (keys.KeyS) iz -= 1; if (keys.KeyA) ix -= 1; if (keys.KeyD) ix += 1;
  let mx = 0, mz = 0;
  if (ix || iz) { const l = Math.hypot(ix, iz); ix /= l; iz /= l; const s = Math.sin(camYaw), c = Math.cos(camYaw); mx = ix * -c + iz * s; mz = ix * s + iz * c; }
  if (AP.move) { [mx, mz] = AP.move; }
  if (AP.target && !bug.onBall) { // 경단 뒤로 가서 목표 쪽으로 민다
    let dx = AP.target[0] - ball.x, dz = AP.target[1] - ball.z; const dl = Math.hypot(dx, dz) || 1; dx /= dl; dz /= dl;
    const bx = ball.x - dx * (ball.r + 0.4), bz = ball.z - dz * (ball.r + 0.4);
    const ex = bx - bug.x, ez = bz - bug.z, el = Math.hypot(ex, ez);
    if (bug.attached || el < 0.35) { mx = dx; mz = dz; }
    else { // 경단을 돌아서 뒤로
      const cx = bug.x - ball.x, cz = bug.z - ball.z, cl = Math.hypot(cx, cz) || 1;
      const cosA = (cx * -dx + cz * -dz) / cl;
      let tx = ex / el, tz = ez / el;
      if (cosA < 0.8) { // 옆으로 돌기 (반지름 유지)
        tx = -cz / cl; tz = cx / cl; if (tx * -dx + tz * -dz < 0) { tx = -tx; tz = -tz; }
        const want = ball.r + 0.7, k = (want - cl) * 2; tx += cx / cl * k; tz += cz / cl * k; const l = Math.hypot(tx, tz); tx /= l; tz /= l;
      }
      mx = tx; mz = tz;
    }
  }
  const moving = Math.hypot(mx, mz) > 0.1;
  const look = keys.KeyQ || AP.look;

  // 경단 위에 올라서기 / 내리기
  const dBall = Math.hypot(bug.x - ball.x, bug.z - ball.z);
  if (pressed.KeyE) {
    if (bug.onBall) { bug.onBall = false; bug.x = ball.x - Math.sin(bug.yaw) * (ball.r + 0.5); bug.z = ball.z - Math.cos(bug.yaw) * (ball.r + 0.5); bug.y = H(bug.x, bug.z); }
    else if (dBall < ball.r + 0.8 && Math.hypot(ball.vx, ball.vz) < 0.6 && bug.stun <= 0) { bug.onBall = true; bug.attached = false; say('경단 위에 올라섰다. (Q: 하늘 보기, Space: 뛰어내리기)', 3); }
  }

  const m = mass(); const [gx, gz] = grad(ball.x, ball.z); const gl2 = gx * gx + gz * gz;
  let ax = -cfg.slopeG * gx / (1 + gl2), az = -cfg.slopeG * gz / (1 + gl2); const ag = Math.hypot(ax, az);

  // 쇠똥구리
  bug.stun = Math.max(0, bug.stun - dt);
  if (bug.onBall) {
    bug.x = ball.x; bug.z = ball.z; bug.y = ballY() + ball.r; bug.grounded = true;
    if (moving) bug.yaw = Math.atan2(mx, mz);
    const grip = cfg.rollback ? cfg.holdH / m : 1e9;
    if (ag > grip * 0.8) { bug.onBall = false; bug.stun = 1; bug.vy = 2; bug.grounded = false; ball.vx += ax * 0.3; onFall('slip'); }
    else { ax = 0; az = 0; ball.vx *= 1 - Math.min(1, 8 * dt); ball.vz *= 1 - Math.min(1, 8 * dt); }
    if (pressed.Space) { bug.onBall = false; bug.vy = 4.6; bug.grounded = false; bug.airV = moving ? [mx * 2.6, mz * 2.6] : [Math.sin(bug.yaw) * 2.2, Math.cos(bug.yaw) * 2.2]; }
  } else {
    const canMove = bug.stun <= 0;
    // 밀기 판정: 경단 쪽으로 움직이면 붙는다
    const tx = (ball.x - bug.x) / (dBall || 1), tz = (ball.z - bug.z) / (dBall || 1);
    const toward = moving && (mx * tx + mz * tz) > 0.35 && dBall < ball.r + 0.6 && bug.y < ballY() + 0.2;
    if (toward && canMove) { bug.attached = true; bug.attachT = 0.35; bug.pushDir = [mx, mz]; }
    else if (bug.attached) { bug.attachT -= dt; if ((moving && (mx * tx + mz * tz) < 0) || bug.attachT <= 0 && moving || dBall > ball.r + 1) bug.attached = false; if (!moving && dBall < ball.r + 0.7) bug.attachT = 0.35; }

    if (bug.attached) {
      const grip = cfg.rollback ? cfg.holdH / m : 1e9;
      if (ag > grip) { // 손이 미끄러짐 → 넘어짐
        bug.attached = false; bug.stun = 1.1; bug.vy = 2.5; bug.grounded = false; bug.airV = [-tx * 1.5 + ax * 0.2, -tz * 1.5 + az * 0.2]; onFall('slip');
      } else if (moving) {
        const p = cfg.pushF / m; let nx = mx * p + ax, nz = mz * p + az;
        // 버티는 중이므로 뒤로 밀리지 않는다
        const along = nx * mx + nz * mz; if (along < 0) { nx -= along * mx; nz -= along * mz; }
        ax = nx; az = nz;
      } else { ax = 0; az = 0; ball.vx *= 1 - Math.min(1, 6 * dt); ball.vz *= 1 - Math.min(1, 6 * dt); }
    }
    if (!cfg.rollback && !bug.attached) { ax *= 0.0; az *= 0.0; ball.vx *= 1 - Math.min(1, 5 * dt); ball.vz *= 1 - Math.min(1, 5 * dt); }

    // 이동
    if (bug.grounded) {
      if (bug.attached) { const d = bug.pushDir; bug.yaw = Math.atan2(d[0], d[1]); }
      else if (canMove && moving) {
        bug.yaw = Math.atan2(mx, mz); const sp = 3.0;
        const nx = bug.x + mx * sp * dt, nz = bug.z + mz * sp * dt;
        const ok = (x, z) => H(x, z) <= bug.y + 0.3 && Math.hypot(...grad(x, z)) < 1.3;
        if (ok(nx, nz)) { bug.x = nx; bug.z = nz; } else if (ok(nx, bug.z)) bug.x = nx; else if (ok(bug.x, nz)) bug.z = nz;
      }
      if (pressed.Space && canMove) { bug.vy = 4.6; bug.grounded = false; bug.attached = false; bug.airV = moving ? [mx * 3, mz * 3] : [0, 0]; }
      else bug.y = H(bug.x, bug.z);
    }
    if (!bug.grounded) {
      bug.vy -= 12 * dt; bug.y += bug.vy * dt;
      const av = bug.airV || [0, 0]; const nx = bug.x + av[0] * dt, nz = bug.z + av[1] * dt;
      if (H(nx, nz) <= bug.y + 0.05) { bug.x = nx; bug.z = nz; }
      if (bug.y <= H(bug.x, bug.z)) { bug.y = H(bug.x, bug.z); bug.vy = 0; bug.grounded = true; }
    }
  }

  // 경단 물리
  const sub = 3, sdt = dt / sub;
  for (let s = 0; s < sub; s++) {
    ball.vx += ax * sdt; ball.vz += az * sdt;
    const damp = 0.55; ball.vx *= 1 - damp * sdt; ball.vz *= 1 - damp * sdt;
    let sp = Math.hypot(ball.vx, ball.vz); const cap = bug.attached ? 2.4 : 9;
    if (sp > cap) { ball.vx *= cap / sp; ball.vz *= cap / sp; }
    const ox = ball.x, oz = ball.z, nx = ox + ball.vx * sdt, nz = oz + ball.vz * sdt;
    if (inRect(nx, nz, SIDE) && !inRect(ox, oz, SIDE)) { ball.vx *= -0.2; ball.vz *= -0.2; }
    else { ball.x = nx; ball.z = nz; }
  }
  ball.x = Math.max(-6.5, Math.min(6.5, ball.x));
  if (bug.attached) { // 미는 동안 쇠똥구리는 경단 뒤에 붙어 따라간다
    const d = bug.pushDir; const tx2 = ball.x - d[0] * (ball.r + 0.38), tz2 = ball.z - d[1] * (ball.r + 0.38);
    bug.x += (tx2 - bug.x) * Math.min(1, 10 * dt); bug.z += (tz2 - bug.z) * Math.min(1, 10 * dt); bug.y = H(bug.x, bug.z);
  } else if (!bug.onBall && bug.y < ballY() + ball.r * 0.6) { // 겹치지 않게
    const dx = bug.x - ball.x, dz = bug.z - ball.z, d = Math.hypot(dx, dz), min = ball.r + 0.32;
    if (d < min && d > 1e-4) { bug.x = ball.x + dx / d * min; bug.z = ball.z + dz / d * min; if (bug.grounded) bug.y = Math.max(bug.y, H(bug.x, bug.z)); }
  }

  // 굴러 내려감 판정
  const bsp = Math.hypot(ball.vx, ball.vz);
  if (cfg.rollback && !bug.attached && !bug.onBall) {
    const down = -(ball.vx * gx + ball.vz * gz) / (Math.hypot(gx, gz) || 1);
    if (!ball.runaway && down > 2.2) { ball.runaway = true; if (bug.stun <= 0) onFall('roll'); }
  }
  if (bsp < 0.3) ball.runaway = false;

  // 똥 조각 · 가시
  DUNG.forEach(([x, z], i) => { if (dungMeshes[i].visible && Math.hypot(ball.x - x, ball.z - z) < ball.r + 0.18) { dungMeshes[i].visible = false; ball.r = Math.min(1.2, ball.r + 0.045); } });
  if (inRect(ball.x, ball.z, THORNS) && bsp > 0.25 && ball.r > 0.4) { ball.r = Math.max(0.4, ball.r - 0.2 * dt * bsp); if (Math.random() < 0.3) spark(); }

  // 이야기 조각
  for (const f of FRAGS) if (!f.got && Math.hypot(bug.x - f.x, bug.z - f.z) < 0.8 && Math.abs(bug.y + 0.3 - f.m.position.y) < 1) { f.got = true; f.m.visible = false; say(f.text, 6); }
  // 체크포인트
  CHECKPOINTS.forEach((z, i) => { if (bug.z > z && i > bug.lastCP) bug.lastCP = i; });
  if (pressed.KeyR) { const z = CHECKPOINTS[bug.lastCP]; G.place(0, z + 1.5, ball.r, 1.2); }

  // 하늘 보기
  lookAmt += ((look ? 1 : 0) - lookAmt) * Math.min(1, 4 * dt);
  if (look && lookAmt > 0.7) {
    const g = grassAt(bug.x, bug.z);
    if (g) {
      if (cfg.grassBlocks && eye() < g.h) { if (grassBlockT <= 0) say('풀에 가려 하늘이 안 보인다…\n더 높은 곳에 올라서야 해.', 3); grassBlockT = 3; }
      else { revealT = 4; if (!seenView[g.view]) { seenView[g.view] = 1; say('별이 길을 가리킨다.', 3); } if (pathT < 20) showPath(g.view); }
    }
  }
  grassBlockT -= dt; revealT -= dt; pathT -= dt;
  const rv = revealT > 0 ? 1 : 0; constel.children.forEach(c => c.material.opacity += (rv - c.material.opacity) * Math.min(1, 3 * dt));
  pathDots.visible = pathT > 0; pathDots.children.forEach((d, i) => d.material.opacity = Math.min(1, pathT / 3) * (0.6 + 0.4 * Math.sin(performance.now() / 300 + i)));
  $('grassVeil').style.opacity = cfg.grassBlocks && look && grassAt(bug.x, bug.z) && eye() < grassAt(bug.x, bug.z).h ? lookAmt * 0.85 : 0;

  // 꼭대기 → 엔딩
  if (!ending && bug.z > 72.5 && bug.grounded) { ending = 0.001; startEnding(); }
  pressed = {};
}

// 가시 파편
const sparks = [];
function spark() { const m = new THREE.Mesh(new THREE.TetrahedronGeometry(0.05), new THREE.MeshLambertMaterial({ color: 0x6a4a2a })); m.position.set(ball.x + (Math.random() - 0.5) * ball.r, ballY() - ball.r * 0.5, ball.z + (Math.random() - 0.5) * ball.r); m.userData.v = [(Math.random() - 0.5) * 2, 2 + Math.random() * 2, (Math.random() - 0.5) * 2]; m.userData.t = 0.8; scene.add(m); sparks.push(m); }

function startEnding() {
  say('', 0); $('msg').style.opacity = 0;
  const lines = falls > 0 && cfg.fallStars ? ['꼭대기에 닿았다.', '넘어진 자리마다 별이 떴다.', '가장 낮은 곳에서, 가장 빛나는 별로.'] : ['꼭대기에 닿았다.', '가장 낮은 곳에서, 가장 빛나는 별로.'];
  lines.forEach((t, i) => setTimeout(() => say(t, 3.5), 1500 + i * 3500));
}

// ───────── 그리기 ─────────
const camPos = new THREE.Vector3(0, 3, -4), camLook = new THREE.Vector3();
function draw(dt) {
  // 경단
  ballMesh.scale.setScalar(ball.r); ballMesh.position.set(ball.x, ballY(), ball.z);
  const sp = Math.hypot(ball.vx, ball.vz);
  if (sp > 1e-3) { const axis = new THREE.Vector3(ball.vz, 0, -ball.vx).normalize(); ballMesh.rotateOnWorldAxis(axis, sp * dt / ball.r); }
  ballBlob.position.set(ball.x, H(ball.x, ball.z) + 0.03, ball.z); ballBlob.scale.setScalar(ball.r * 1.05);
  // 쇠똥구리: 밀 때는 물구나무 (머리 아래, 뒷다리로 민다)
  bugG.position.set(bug.x, bug.y, bug.z);
  const pushing = bug.attached;
  const yaw = pushing ? bug.yaw + Math.PI : bug.yaw;
  bugG.rotation.y += ((yaw - bugG.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, 10 * dt);
  const pitch = pushing ? 0.9 : 0; bugBody.rotation.x += (pitch - bugBody.rotation.x) * Math.min(1, 8 * dt);
  bugBody.position.y = pushing ? 0.1 : 0;
  if (bug.stun > 0) bugBody.rotation.z = Math.sin(bug.stun * 14) * 0.8 * bug.stun; else bugBody.rotation.z *= 0.8;
  const walking = (keys.KeyW || keys.KeyA || keys.KeyS || keys.KeyD || AP.target || AP.move) && bug.grounded;
  bug.legT += dt * (walking ? 14 : 0);
  bug.legs.forEach((l, i) => { const ph = bug.legT + (i % 2 ? 0 : Math.PI) + l.row * 2.1; l.pivot.rotation.y = Math.sin(ph) * 0.45; l.pivot.rotation.z = Math.max(0, Math.cos(ph)) * 0.3 * l.side; });
  bugBlob.position.set(bug.x, H(bug.x, bug.z) + 0.035, bug.z);
  FRAGS.forEach(f => { f.m.rotation.y += dt * 1.5; f.m.position.y = H(f.x, f.z) + 0.5 + Math.sin(performance.now() / 500) * 0.08; });
  for (let i = sparks.length - 1; i >= 0; i--) { const s = sparks[i], v = s.userData.v; v[1] -= 9 * dt; s.position.x += v[0] * dt; s.position.y += v[1] * dt; s.position.z += v[2] * dt; if ((s.userData.t -= dt) < 0) { scene.remove(s); sparks.splice(i, 1); } }
  fallStarMat.size = 4 + Math.sin(performance.now() / 400) * 1;

  // 카메라: 낮은 3인칭, 하늘이 보이게. 밀 때는 천천히 진행 방향으로 돈다
  if (bug.attached && !drag) { const want = Math.atan2(bug.pushDir[0], bug.pushDir[1]); camYaw += (((want - camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, 0.9 * dt); }
  const tgt = new THREE.Vector3(bug.x * 0.65 + ball.x * 0.35, 0, bug.z * 0.65 + ball.z * 0.35); tgt.y = bug.y * 0.65 + ballY() * 0.35 + 0.4;
  if (ending) {
    ending += dt; const k = Math.min(1, ending / 5);
    camPos.lerp(new THREE.Vector3(bug.x, bug.y + 1.2 + k * 2, bug.z - 3), Math.min(1, dt * 1.5));
    camLook.lerp(new THREE.Vector3(bug.x, bug.y + 2 + k * 22, bug.z + 40), Math.min(1, dt * 1.2));
    if (cfg.fallStars) { fallLineGeo.setDrawRange(0, Math.min(fallCount, Math.floor(Math.max(0, ending - 3) * 2) + 1)); fallLine.material.opacity = Math.min(0.8, Math.max(0, (ending - 3) / 2)); fallStarMat.size = 5 + k * 6; }
    revealT = 1;
  } else {
    const dist = 4.2 + ball.r * 1.6, hgt = 1.3 + ball.r * 0.6 + camPitchUser * 4;
    const want = new THREE.Vector3(tgt.x - Math.sin(camYaw) * dist, tgt.y + hgt, tgt.z - Math.cos(camYaw) * dist);
    want.y = Math.max(want.y, H(want.x, want.z) + 0.6);
    const lookUpPos = new THREE.Vector3(bug.x - Math.sin(camYaw) * 1.4, bug.y + 0.5, bug.z - Math.cos(camYaw) * 1.4);
    want.lerp(lookUpPos, lookAmt);
    camPos.lerp(want, Math.min(1, dt * 5));
    const lk = tgt.clone().add(new THREE.Vector3(Math.sin(camYaw) * 3, 0.8, Math.cos(camYaw) * 3));
    lk.lerp(new THREE.Vector3(bug.x + Math.sin(camYaw) * 6, bug.y + 14, bug.z + Math.cos(camYaw) * 6), lookAmt);
    camLook.lerp(lk, Math.min(1, dt * 6));
  }
  camera.position.copy(camPos); camera.lookAt(camLook);
  if (msgT > 0) { msgT -= dt; if (msgT <= 0) $('msg').style.opacity = 0; }
  renderer.render(scene, camera);
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now;
  if (!ending) step(dt); else pressed = {};
  draw(dt);
  requestAnimationFrame(loop);
}
restart(); G.preset('추천 (전부)');
requestAnimationFrame(loop);
setTimeout(() => $('intro').style.opacity = 0, 6000);
addEventListener('keydown', e => { if (e.code === 'Tab') $('panel').classList.toggle('hide'); });
