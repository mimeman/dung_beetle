// 똥파티 v2 — 큰 섬 · 각자 경단 · 랜덤 시작 · 방귀 안개가 좁혀 옴 · 마지막 1마리 승리
import * as C from '../common.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
const { THREE, scene, camera, renderer } = C;
const A = window.ASSETS || {};
const b64buf = d => { const s = atob(d.split(',')[1]); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
const texL = new THREE.TextureLoader(), tex = n => { const t = texL.load(A[n]); t.colorSpace = THREE.SRGBColorSpace; return t; };
const $ = id => document.getElementById(id);
C.setupWorld({ near: 40, far: 140, low: 0xffe0b0, top: 0x6aa8e8, light: 1.25, fog: 0xcfe4f0 });
const sun = new THREE.DirectionalLight(0xfff0d0, 1.3); sun.position.set(30, 50, 20); scene.add(sun);

// ───────── 섬 지형 (매끈한 언덕) ─────────
const R_ISLAND = 46;
let seed = 1; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
let hills = [];
function H(x, z) {
  const r = Math.hypot(x, z); let h = 0; for (const [hx, hz, hr, hh] of hills) { const d = Math.hypot(x - hx, z - hz) / hr; if (d < 1) h += hh * (1 + Math.cos(d * Math.PI)) / 2; }
  h += Math.sin(x * 0.11) * Math.cos(z * 0.09) * 0.35;
  if (r > R_ISLAND - 4) h -= ((r - (R_ISLAND - 4)) / 4) ** 2 * 3; // 가장자리는 물로 떨어짐
  return h;
}
const terrainMat = new THREE.MeshLambertMaterial({ vertexColors: true });
let terrain = null;
const SEA_Y = -1.6;
const sea = new THREE.Mesh(new THREE.CircleGeometry(260, 48), new THREE.MeshLambertMaterial({ color: 0x5ab0d8, transparent: true, opacity: 0.92 })); sea.rotation.x = -Math.PI / 2; sea.position.y = SEA_Y; scene.add(sea);
function buildTerrain() {
  if (terrain) scene.remove(terrain);
  const g = new THREE.PlaneGeometry(R_ISLAND * 2 + 12, R_ISLAND * 2 + 12, 110, 110); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [];
  for (let i = 0; i < p.count; i++) { const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y); const k = Math.min(1, Math.max(0, (y + 0.5) / 3)); const sand = y < -0.4; col.push(...(sand ? [0.93, 0.83, 0.6] : [0.45 + k * 0.2, 0.72 + k * 0.08, 0.32 + k * 0.05])); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals(); terrain = new THREE.Mesh(g, terrainMat); scene.add(terrain);
}

// ───────── 스타일라이즈 소품 (레포 StylizedNatureBundle) ─────────
const PROPS = {};
function loadProp(n, kind, height) {
  if (!A[n]) return null; const o = new FBXLoader().parse(b64buf(A[n]), '');
  o.traverse(c => { if (c.isMesh) { const m = [].concat(c.material).map(m => /Veg/.test(m.name) ? vegMat : /Tree/.test(m.name) ? barkMat : rockMat); c.material = m.length === 1 ? m[0] : m; } });
  const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); o.scale.multiplyScalar(height / s.y); const b2 = new THREE.Box3().setFromObject(o), c = b2.getCenter(new THREE.Vector3());
  const w = new THREE.Group(); o.position.set(-c.x, -b2.min.y, -c.z); w.add(o); w.userData = { kind, rad: kind === 'tree' ? 0.9 : Math.max(b2.max.x - b2.min.x, b2.max.z - b2.min.z) * 0.42 }; return w;
}
const vegMat = new THREE.MeshLambertMaterial({ map: A['T_SNB_Vegetation_BaseColor.png'] ? tex('T_SNB_Vegetation_BaseColor.png') : null, alphaTest: 0.5, side: THREE.DoubleSide });
const barkMat = new THREE.MeshLambertMaterial({ map: A['T_SNB_Trees_BaseColor.jpg'] ? tex('T_SNB_Trees_BaseColor.jpg') : null });
const rockMat = new THREE.MeshLambertMaterial({ map: A['T_SNB_Rocks_BaseColor.jpg'] ? tex('T_SNB_Rocks_BaseColor.jpg') : null });
for (const [n, k, h] of [['Tree_01_a_LOD0.fbx', 'tree', 14], ['Tree_04_a_LOD0.fbx', 'tree', 9], ['Rock_01_LOD0.fbx', 'rock', 1.6], ['Rock_12_LOD0.fbx', 'rock', 3], ['Rock_06_LOD0.fbx', 'rock', 2], ['Bush_01_a.fbx', 'bush', 1.4], ['Bush_02_a.fbx', 'bush', 1.6]]) PROPS[n] = loadProp(n, k, h);
const world = new THREE.Group(); scene.add(world);
let solids = [];

// ───────── 지형 함정: 규격표대로 랜덤 배치 ─────────
// 종류마다 크기 S/M/L 세 규격만 씀. 10 m 칸마다 한 번 굴려 놓음 · 시작 위치 6 m 안에는 안 놓음
const HAZ = {
  water: { name: '물웅덩이', color: 0x4aa0d0, sizes: [1.5, 2.5, 3.5], effect: '느려짐 50% · 미끄러움' },
  mud: { name: '진흙', color: 0x6a4a2a, sizes: [1.2, 2, 2.8], effect: '다리가 빠져 2초 못 움직임' },
  thorn: { name: '가시덤불', color: 0x3a6a2a, sizes: [1, 1.6, 2.2], effect: '피해 8 · 튕겨 나옴' },
};
let hazards = [];
function buildMap(spawns) {
  world.clear(); solids = []; hazards = [];
  hills = []; for (let i = 0; i < 9; i++) { const a = rnd() * 6.28, d = rnd() * 30; hills.push([Math.sin(a) * d, Math.cos(a) * d, 8 + rnd() * 10, 1 + rnd() * 2.5]); } buildTerrain();
  const free = (x, z, m) => Math.hypot(x, z) < R_ISLAND - 7 && spawns.every(s => Math.hypot(s[0] - x, s[1] - z) > 6) && solids.every(s => Math.hypot(s.x - x, s.z - z) > s.r + m) && hazards.every(h => Math.hypot(h.x - x, h.z - z) > h.r + m);
  for (let gx = -R_ISLAND; gx < R_ISLAND; gx += 10) for (let gz = -R_ISLAND; gz < R_ISLAND; gz += 10) {
    const x = gx + 2 + rnd() * 6, z = gz + 2 + rnd() * 6, roll = rnd();
    if (roll < 0.32) { const keys = Object.keys(HAZ), k = keys[Math.floor(rnd() * 3)], si = Math.floor(rnd() * 3), r = HAZ[k].sizes[si]; if (!free(x, z, r + 1)) continue; addHaz(k, x, z, r, si); }
    else if (roll < 0.62) { const list = ['Tree_01_a_LOD0.fbx', 'Tree_04_a_LOD0.fbx', 'Rock_12_LOD0.fbx', 'Rock_06_LOD0.fbx', 'Rock_01_LOD0.fbx']; const n = list[Math.floor(rnd() * list.length)]; if (!PROPS[n] || !free(x, z, 2)) continue; const o = PROPS[n].clone(); const s = 0.8 + rnd() * 0.5; o.scale.setScalar(s); o.position.set(x, H(x, z) - 0.2, z); o.rotation.y = rnd() * 6; world.add(o); solids.push({ x, z, r: o.userData.rad * s }); }
  }
  for (let i = 0; i < 70; i++) { const a = rnd() * 6.28, d = rnd() * (R_ISLAND - 6), x = Math.sin(a) * d, z = Math.cos(a) * d; const n = rnd() < 0.5 ? 'Bush_01_a.fbx' : 'Bush_02_a.fbx'; if (!PROPS[n] || hazards.some(h => Math.hypot(h.x - x, h.z - z) < h.r + 1)) continue; const o = PROPS[n].clone(); o.position.set(x, H(x, z) - 0.1, z); o.rotation.y = rnd() * 6; o.scale.setScalar(0.6 + rnd() * 0.6); world.add(o); }
}
function addHaz(k, x, z, r, si) {
  const H0 = HAZ[k]; let m;
  if (k === 'thorn') { m = new THREE.Group(); for (let i = 0; i < 6 + si * 5; i++) { const a = rnd() * 6.28, d = rnd() * r * 0.85, sp = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.9 + rnd() * 0.6, 4), new THREE.MeshLambertMaterial({ color: 0x4a7a2a, flatShading: true })); sp.position.set(Math.sin(a) * d, 0.4, Math.cos(a) * d); sp.rotation.set(rnd() - 0.5, 0, rnd() - 0.5); m.add(sp); } const base = new THREE.Mesh(new THREE.CircleGeometry(r, 24), new THREE.MeshLambertMaterial({ color: 0x2a4a1a, transparent: true, opacity: 0.6 })); base.rotation.x = -Math.PI / 2; base.position.y = 0.05; m.add(base); }
  else { m = new THREE.Mesh(new THREE.CircleGeometry(r, 28), new THREE.MeshLambertMaterial({ color: H0.color, transparent: true, opacity: k === 'water' ? 0.75 : 0.92 })); m.rotation.x = -Math.PI / 2; }
  m.position.set(x, H(x, z) + 0.06, z); world.add(m); hazards.push({ k, x, z, r, m });
}

// ───────── 참가자 ─────────
const COLORS = [0xffe0a0, 0xffb070, 0x90e0ff, 0xc8a0ff, 0xa0ffb0, 0xff9ab0];
const HATS = ['🎩 실크햇', '🌼 꽃 화관', '🎀 리본', '👑 왕관', '🧢 야구모자', '🍄 버섯 모자'];
let beetleG = null;
const ballGeo = new THREE.IcosahedronGeometry(0.5, 2), ballMat = new THREE.MeshLambertMaterial({ map: A['DungBall_basecolor.JPEG'] ? tex('DungBall_basecolor.JPEG') : null, color: 0xd0a070 });
const P = [];
function makeBug(i, name, bot, x, z) {
  const g = new THREE.Group(); scene.add(g); let mx = null;
  if (beetleG) { const o = SkeletonUtils.clone(beetleG.scene); o.traverse(c => { if (c.isMesh) { c.material = new THREE.MeshLambertMaterial({ map: c.material.map, color: COLORS[i] }); c.frustumCulled = false; } }); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); o.scale.multiplyScalar(1.1 / Math.max(s.x, s.y, s.z)); o.position.y = -new THREE.Box3().setFromObject(o).min.y; g.add(o); mx = new THREE.AnimationMixer(o); mx.clipAction(beetleG.animations.find(a => a.name === 'walk')).play(); }
  const ball = new THREE.Mesh(ballGeo, ballMat); scene.add(ball);
  const tag = document.createElement('div'); tag.className = 'tag'; tag.innerHTML = `${name}<div class="mhp"><i></i></div>`; tag.style.color = '#' + COLORS[i].toString(16); document.body.appendChild(tag);
  const sh = C.blob(0.45);
  return { i, name, bot, g, mx, ball, tag, sh, hat: HATS[i % HATS.length], x, z, y: H(x, z), vx: 0, vz: 0, vy: 0, face: Math.random() * 6, hp: 100, alive: true, dash: 0, dashCD: 0, stuck: 0, item: null, stun: 0, think: 0, mvx: 0, mvz: 0, falling: false, place: 0, kos: 0, wander: [x, z], slow: 1, ground: true };
}
const ITEMS = { bat: { name: '야구방망이', icon: '🏏' }, wet: { name: '물똥', icon: '💧' }, fart: { name: '방귀', icon: '💨' }, missile: { name: '똥 미사일', icon: '🚀' } };
const boxes = [], puddles = [], shots = [], fxs = [];
const boxGeo = new THREE.BoxGeometry(0.7, 0.7, 0.7), boxMat = new THREE.MeshLambertMaterial({ color: 0xffcf5a, emissive: 0x403000 });
function spawnBox() { for (let k = 0; k < 30; k++) { const a = Math.random() * 6.28, d = Math.random() * zoneR * 0.9, x = zoneC[0] + Math.sin(a) * d, z = zoneC[1] + Math.cos(a) * d; if (Math.hypot(x, z) < R_ISLAND - 6 && !hazards.some(h => Math.hypot(h.x - x, h.z - z) < h.r + 0.5) && !solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 0.6)) { const m = new THREE.Mesh(boxGeo, boxMat); scene.add(m); boxes.push({ m, x, z }); return; } } }

// 방귀 안개 (좁혀 오는 구역)
const zoneMat = new THREE.MeshBasicMaterial({ color: 0x9aff5a, transparent: true, opacity: 0.22, side: THREE.DoubleSide, depthWrite: false });
const zoneWall = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 14, 64, 1, true), zoneMat); zoneWall.position.y = 4; scene.add(zoneWall);
let zoneR = 60, zoneC = [0, 0], zoneT = [0, 0];

// ───────── 흐름 ─────────
let mode = 'title', t = 0, uiT = 0, round = 0, me = null, matchNames = [], boxT = 0, N = 6;
const BOTNAMES = ['굴리기장인', '경단러버', '냄새대장', '말똥구리99', '똥손아님', '데굴데굴', '쇠똥이', '풍뎅이형', '풀숲닌자', '똥파티왕'];
function show(id) { for (const k of ['title', 'match', 'intro', 'over']) $(k).classList.toggle('on', k === id); $('hudbox').classList.toggle('on', id === null); }
function clearRound() { for (const p of P) { scene.remove(p.g, p.ball, p.sh); p.tag.remove(); } P.length = 0; for (const a of [boxes, puddles, shots]) { for (const b of a) scene.remove(b.m); a.length = 0; } }
function startRound() {
  clearRound(); round++; seed = 1 + Math.floor(Math.random() * 1e6);
  // 랜덤 시작 위치: 서로 18 m 이상 떨어지게
  const sp = []; while (sp.length < N) { const a = rnd() * 6.28, d = 8 + rnd() * 30, q = [Math.sin(a) * d, Math.cos(a) * d]; if (sp.every(s => Math.hypot(s[0] - q[0], s[1] - q[1]) > 18 - Math.min(10, sp.length))) sp.push(q); }
  buildMap(sp);
  ['나', ...matchNames].forEach((n, i) => P.push(makeBug(i, n, i > 0, sp[i][0], sp[i][1])));
  me = P[0]; t = 0; zoneR = 52; zoneC = [0, 0]; zoneT = [(rnd() - 0.5) * 20, (rnd() - 0.5) * 20]; boxT = 0; for (let i = 0; i < 14; i++) spawnBox();
  camYaw = me.face + Math.PI; mode = 'intro'; show('intro'); $('iRound').textContent = `라운드 ${round}`; $('iMap').textContent = `참가 ${N}마리`;
  $('iDesc').textContent = `함정 ${hazards.length}곳 · 상자 ${boxes.length}개 · 60초부터 방귀 안개가 좁혀 옴`;
  let c = 3; const cd = () => { $('iCount').textContent = c || '굴려!'; C.SFX.pick(c ? 2 : 10); if (c-- > 0) setTimeout(cd, 700); else setTimeout(() => { $('iCount').textContent = ''; mode = 'play'; show(null); }, 400); }; setTimeout(cd, 1500);
}
function startMatch() {
  show('match'); C.SFX.good(); matchNames = BOTNAMES.slice().sort(() => Math.random() - 0.5).slice(0, N - 1);
  const slots = $('slots'); slots.innerHTML = ['나', ...matchNames].map((n, i) => `<div class="slot${i ? '' : ' in'}"><div class="ball" style="--c:#${COLORS[i].toString(16)}"></div><b>${i ? '찾는 중…' : n}</b></div>`).join('');
  let found = 0; const t0 = performance.now(); $('mstat').textContent = '똥 냄새를 맡고 상대를 찾는 중';
  const it = setInterval(() => { const sec = (performance.now() - t0) / 1000; $('mtime').textContent = `0:${String(Math.floor(sec)).padStart(2, '0')}`;
    if (found < N - 1 && sec > 0.8 + found * (0.4 + Math.random() * 0.6)) { found++; slots.children[found].classList.add('in'); slots.children[found].querySelector('b').textContent = matchNames[found - 1]; C.SFX.pick(found * 2); }
    if (found === N - 1) { clearInterval(it); $('mstat').textContent = `${N}마리 모임! 섬으로 이동 중`; setTimeout(startRound, 1000); } }, 100);
  $('bCancel').onclick = () => { clearInterval(it); show('title'); };
}
function endRound() {
  mode = 'over'; const win = P.find(p => p.alive) || P[0]; const iWon = win === me;
  const loot = iWon ? P.filter(p => p !== me).map(p => p.hat) : [];
  if (iWon) localStorage.dungLoot = JSON.stringify([...JSON.parse(localStorage.dungLoot || '[]'), ...loot]);
  localStorage.dungCoin = +(localStorage.dungCoin || 0) + (iWon ? 40 : 5 + (N - me.place) * 4);
  setTimeout(() => {
    $('overT').textContent = iWon ? '마지막까지 버텼다!' : `${win.name} 승리`; $('overS').textContent = iWon ? '진 상대들의 장식을 전리품으로 가져옴' : `${me.place}등 · 다음 판에서 되찾자`;
    const order = [...P].sort((a, b) => (b.alive - a.alive) || (a.place - b.place));
    $('rank').innerHTML = order.map((p, k) => `<div class="rk${p === me ? ' me' : ''}"><em>${k + 1}</em><div class="ball" style="--c:#${COLORS[p.i].toString(16)}"></div><b>${p.name}</b><span>쓰러뜨림 ${p.kos}</span></div>`).join('');
    $('loot').innerHTML = iWon ? '<h3>전리품</h3>' + loot.map(h => `<i>${h}</i>`).join('') : `<h3>잃은 장식</h3><i>${me.hat}</i><br><small>장식만 오가는 규칙 · 능력치에는 영향 없음</small>`;
    $('coin').textContent = `🪙 ${localStorage.dungCoin}`; show('over'); iWon ? C.SFX.win() : C.SFX.fall();
  }, 1500);
}
// 상점: 오른쪽에서 밀려 나오는 패널
const SHOP = [['🎩', '실크햇', 40], ['🌼', '꽃 화관', 30], ['👑', '왕관', 120], ['🕶', '선글라스', 50], ['✨', '반짝 경단', 80], ['🌈', '무지개 경단', 150], ['🎀', '리본', 25], ['🍄', '버섯 모자', 60]];
function shop(open) {
  if (open) { const inv = JSON.parse(localStorage.dungLoot || '[]'); $('shopList').innerHTML = SHOP.map(([e, n, c]) => `<div class="sitem"><div class="big2">${e}</div><div><b>${n}</b><small>${inv.some(h => h.includes(n)) ? '가지고 있음' : '꾸미기 전용'}</small></div><em>🪙 ${c}</em></div>`).join(''); $('inv').textContent = inv.length ? '내 장식 ' + inv.length + '개' : '내 장식 없음 · 판에서 이기면 상대 장식을 가져옴'; $('coin2').textContent = `🪙 ${localStorage.dungCoin || 0}`; C.SFX.good(); }
  $('shop').classList.toggle('open', open); $('shopDim').classList.toggle('on', open);
}
$('bPlay').onclick = startMatch; $('bShop').onclick = () => shop(true); $('bShopX').onclick = $('shopDim').onclick = () => shop(false); $('bShop2').onclick = () => shop(true);
$('bAgain').onclick = startMatch; $('bLobby').onclick = () => { clearRound(); mode = 'title'; show('title'); };
const AP = window.AP = { on: false };

// ───────── 카메라: 휴먼폴플랫식 (가까운 3인칭 · 마우스로 돌림) ─────────
let camYaw = 0, camPitch = 0.32, camDist = 4.2, camMode = 0;
const CAMS = ['가까운 3인칭', '높은 시점'];
renderer.domElement.addEventListener('click', () => { if (mode === 'play' && !AP.on) renderer.domElement.requestPointerLock?.(); });
addEventListener('mousemove', e => { if (document.pointerLockElement === renderer.domElement || e.buttons === 2) { camYaw -= e.movementX * 0.004; camPitch = Math.max(0.05, Math.min(1.2, camPitch + e.movementY * 0.003)); } });
addEventListener('contextmenu', e => e.preventDefault());
addEventListener('wheel', e => { camDist = Math.max(2.4, Math.min(9, camDist + e.deltaY * 0.004)); });
function camUpdate(dt) {
  if (C.pressed.KeyV) { camMode = (camMode + 1) % 2; C.pop('시점: ' + CAMS[camMode], '#fff4dc', 1); }
  if (C.keys.KeyQ) camYaw += dt * 2; if (C.keys.KeyE) camYaw -= dt * 2;
  const f = me && (me.alive || me.falling) ? me : P.find(p => p.alive) || P[0]; if (!f) return;
  if (AP.on && (f.mvx || f.mvz)) { let d = ((Math.atan2(f.mvx, f.mvz) - camYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI; camYaw += d * Math.min(1, dt * 1.5); }
  const dist = camMode ? 14 : camDist, pitch = camMode ? 0.95 : camPitch;
  const want = new THREE.Vector3(f.x - Math.sin(camYaw) * Math.cos(pitch) * dist, f.y + 1 + Math.sin(pitch) * dist, f.z - Math.cos(camYaw) * Math.cos(pitch) * dist);
  want.y = Math.max(want.y, H(want.x, want.z) + 0.5);
  C.cam.pos.lerp(want, Math.min(1, dt * 10)); C.cam.look.lerp(new THREE.Vector3(f.x, f.y + 0.9, f.z), Math.min(1, dt * 12));
}

// ───────── 행동 ─────────
const nearestFoe = (p, max = 99) => { let b = null, bd = max; for (const q of P) if (q !== p && q.alive && !q.falling) { const d = Math.hypot(q.x - p.x, q.z - p.z); if (d < bd) { bd = d; b = q; } } return b; };
function hurt(q, dmg, nx, nz, f, by) {
  if (q.falling || !q.alive) return; q.hp -= dmg; q.vx += nx * f; q.vz += nz * f; q.vy = Math.max(q.vy, f * 0.25); q.ground = false; q.stun = 0.4; q.lastHit = by; q.lastHitT = t;
  if (q === me || by === me) C.cam.shake = Math.max(C.cam.shake, 0.3); C.SFX.thump(); C.burst(q.x, q.y + 0.6, q.z, 6, 0x8a6a4a, 3);
  if (q.hp <= 0) ko(q, by);
}
function ko(q, by) { if (!q.alive) return; q.alive = false; q.place = P.filter(p => p.alive).length + 1; if (by && by !== q) by.kos++; C.burst(q.x, q.y + 0.5, q.z, 18, COLORS[q.i], 5); C.pop(`${q.name} 탈락${by && by !== q ? ' · ' + by.name : ''}`, '#' + COLORS[q.i].toString(16), 1.2); if (q === me) C.SFX.fall(); feed(q, by); }
function feed(q, by) { const d = document.createElement('div'); d.innerHTML = by && by !== q ? `<b style="color:#${COLORS[by.i].toString(16)}">${by.name}</b> → <b style="color:#${COLORS[q.i].toString(16)}">${q.name}</b>` : `<b style="color:#${COLORS[q.i].toString(16)}">${q.name}</b> 탈락`; $('feed').prepend(d); setTimeout(() => d.remove(), 5000); }
function useItem(p) {
  const it = p.item; if (!it || !p.alive) return; p.item = null; const fx = Math.sin(p.face), fz = Math.cos(p.face);
  if (it === 'bat') { C.snd(500, 0.15, 'sawtooth', 0.08, 120); swing(p); for (const q of P) if (q !== p && q.alive) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 2.6 && (dx * fx + dz * fz) / (d || 1) > 0.2) hurt(q, 30, dx / d, dz / d, 16, p); } }
  if (it === 'fart') { C.noise(0.6, 0.35, 260); ring(p.x, p.y, p.z, 3.4, 0x9aff5a); for (const q of P) if (q !== p && q.alive) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 3.4) hurt(q, 12, dx / (d || 1), dz / (d || 1), 12, p); } }
  if (it === 'wet') { const tg = nearestFoe(p, 12); const tx = tg ? tg.x : p.x + fx * 6, tz = tg ? tg.z : p.z + fz * 6; const m = new THREE.Mesh(new THREE.SphereGeometry(0.28, 8, 6), new THREE.MeshLambertMaterial({ color: 0x7a5a3a })); scene.add(m); shots.push({ type: 'lob', m, sx: p.x, sy: p.y, sz: p.z, tx, tz, k: 0, by: p }); }
  if (it === 'missile') { const tg = nearestFoe(p, 25); if (tg) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.22, 8, 6), new THREE.MeshLambertMaterial({ color: 0xff9a4a, emissive: 0x402000 })); scene.add(m); shots.push({ type: 'missile', m, x: p.x, y: p.y + 0.8, z: p.z, tg, life: 4, by: p }); C.snd(300, 0.2, 'triangle', 0.08, 700); } }
}
function ring(x, y, z, r, color) { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.8, r, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, y + 0.2, z); scene.add(m); fxs.push({ m, t: 0.4 }); }
function swing(p) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 1.9).translate(0, 0, 0.95), new THREE.MeshLambertMaterial({ color: 0xc89a5a })); scene.add(m); fxs.push({ m, t: 0.25, spin: p.face - 1.4, p }); }
function tryDash(p) { if (p.dashCD > 0 || p.stuck > 0 || !p.alive) return; p.dash = 0.3; p.dashCD = 1.3; p.vx += Math.sin(p.face) * 10; p.vz += Math.cos(p.face) * 10; if (p === me) C.snd(220, 0.12, 'triangle', 0.1, 90); }
function control(p, dt) {
  if (!p.bot && !AP.on) { const [mx, mz] = C.wasd(); const c = Math.cos(camYaw), s = Math.sin(camYaw); p.mvx = mx * c + mz * s; p.mvz = -mx * s + mz * c; if (C.pressed.Space) tryDash(p); if (C.pressed.ShiftLeft || C.pressed.KeyF || C.pressed.Mouse0) useItem(p); return; }
  p.think -= dt; if (p.think > 0) return; p.think = 0.2 + Math.random() * 0.2;
  const foe = nearestFoe(p, t < 25 ? 7 : p.hp > 40 ? 22 : 8); let tx = p.wander[0], tz = p.wander[1];
  const box = !p.item && boxes.reduce((b, q) => { const d = Math.hypot(q.x - p.x, q.z - p.z); return d < (b ? b.d : 14) ? { q, d } : b; }, null);
  if (box) { tx = box.q.x; tz = box.q.z; } else if (foe) { tx = foe.x; tz = foe.z; } else if (Math.hypot(tx - p.x, tz - p.z) < 2 || Math.random() < 0.02) { const a = Math.random() * 6.28, d = Math.random() * zoneR * 0.7; p.wander = [zoneT[0] + Math.sin(a) * d, zoneT[1] + Math.cos(a) * d]; }
  if (Math.hypot(p.x - zoneC[0], p.z - zoneC[1]) > zoneR - 3) { tx = zoneC[0]; tz = zoneC[1]; }
  let dx = tx - p.x, dz = tz - p.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  for (const h of hazards) { const hx = p.x + dx * 2.5 - h.x, hz = p.z + dz * 2.5 - h.z; if (Math.hypot(hx, hz) < h.r + 0.6) { dx += hx * 0.6; dz += hz * 0.6; } } // 함정 피하기
  if (Math.hypot(p.x + dx * 3, p.z + dz * 3) > R_ISLAND - 6) { dx = -p.x; dz = -p.z; }
  const l = Math.hypot(dx, dz) || 1; p.mvx = dx / l; p.mvz = dz / l;
  if (foe && Math.hypot(foe.x - p.x, foe.z - p.z) < 3.2 && Math.random() < 0.45) tryDash(p);
  if (p.item && foe && Math.hypot(foe.x - p.x, foe.z - p.z) < (p.item === 'bat' ? 2.2 : p.item === 'fart' ? 2.8 : 10) && Math.random() < 0.6) useItem(p);
}
addEventListener('mousedown', e => { if (e.button === 0 && document.pointerLockElement) C.press('Mouse0', true); });
addEventListener('mouseup', e => { if (e.button === 0) C.press('Mouse0', false); });

new GLTFLoader().parse(b64buf(A['Beetle.glb']), '', g => { beetleG = g; seed = 7; buildMap([]); show('title'); });
C.help('W/A/S/D 이동 (카메라 기준) · 마우스 이동 카메라 (클릭해서 잠금) · 휠 거리 · Space 경단 돌진 · 왼쪽 클릭/Shift 아이템 · V 시점 · Esc 마우스 풀기');

const minimap = $('mini').getContext('2d');
C.run(dt => {
  uiT += dt;
  for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.t -= dt; if (f.spin !== undefined) { f.m.position.set(f.p.x, f.p.y + 0.6, f.p.z); f.m.rotation.y = f.spin += dt * 14; } else { f.m.scale.multiplyScalar(1 + dt * 3); f.m.material.opacity = f.t; } if (f.t <= 0) { scene.remove(f.m); fxs.splice(i, 1); } }
  if (mode === 'title' || mode === 'match') { const a = uiT * 0.08; C.cam.pos.set(Math.sin(a) * 40, 18, Math.cos(a) * 40); C.cam.look.set(0, 0, 0); zoneWall.visible = false; return; }
  zoneWall.visible = true;
  if (mode === 'intro') { camUpdate(dt); placeAll(dt, true); return; }
  if (mode === 'over') { camUpdate(dt); placeAll(dt, false); C.partsTick(dt); return; }
  t += dt;
  // 안개: 60초부터 150초까지 52 m → 6 m, 중심도 천천히 이동
  if (t > 60) { const k = Math.min(1, (t - 60) / 90); zoneR = 52 - 46 * k; zoneC = [zoneT[0] * k, zoneT[1] * k]; }
  zoneWall.scale.set(zoneR, 1, zoneR); zoneWall.position.set(zoneC[0], 4, zoneC[1]);
  if ((boxT -= dt) <= 0) { boxT = 3; if (boxes.length < 14) spawnBox(); }
  for (const p of P) {
    if (!p.alive) { if (p.falling) { p.vy -= 20 * dt; p.y += p.vy * dt; } continue; }
    p.dashCD -= dt; p.dash -= dt; p.stun -= dt; p.stuck -= dt;
    control(p, dt);
    if (p.mvx || p.mvz) p.face = Math.atan2(p.mvx, p.mvz);
    let slow = 1, fric = 7; for (const h of hazards) if (Math.hypot(h.x - p.x, h.z - p.z) < h.r && p.ground) {
      if (h.k === 'water') { slow = 0.5; fric = 1.5; if (Math.random() < 0.2) C.burst(p.x, p.y + 0.1, p.z, 1, 0xa0d8ff, 1); }
      if (h.k === 'mud' && p.stuck <= -1.5) { p.stuck = 2; if (p === me) C.pop('진흙에 다리가 빠졌다!', '#c8a070', 1); }
      if (h.k === 'thorn' && (p.thornT || 0) < t) { p.thornT = t + 0.8; const dx = p.x - h.x, dz = p.z - h.z, d = Math.hypot(dx, dz) || 1; hurt(p, 8, dx / d, dz / d, 9, null); }
    }
    for (const q of puddles) if (Math.hypot(q.x - p.x, q.z - p.z) < q.r && p.ground && p.stuck <= -1 && q.by !== p) { p.stuck = 3; if (p === me) C.pop('물똥에 다리가 빠졌다!', '#c8a070', 1); C.snd(120, 0.4, 'sine', 0.2, 60); }
    const ctrl = p.stun > 0 || p.stuck > 0 ? 0 : 1, sp = 5.2 * slow;
    if (p.ground) { p.vx += ((p.mvx * sp * ctrl - p.vx) * Math.min(1, fric * dt)); p.vz += ((p.mvz * sp * ctrl - p.vz) * Math.min(1, fric * dt)); }
    if (p.stuck > 0) { p.vx *= 0.85; p.vz *= 0.85; }
    let nx = p.x + p.vx * dt, nz = p.z + p.vz * dt;
    for (const s of solids) { const dx = nx - s.x, dz = nz - s.z, d = Math.hypot(dx, dz), m = s.r + 0.45; if (d < m && d > 1e-3) { nx = s.x + dx / d * m; nz = s.z + dz / d * m; const vn = (p.vx * dx + p.vz * dz) / d; if (vn < 0) { p.vx -= dx / d * vn; p.vz -= dz / d * vn; } } }
    p.x = nx; p.z = nz;
    const gy = H(p.x, p.z);
    if (!p.ground) { p.vy -= 20 * dt; p.y += p.vy * dt; if (p.y <= gy) { p.y = gy; p.vy = 0; p.ground = true; } } else { p.y = gy; }
    if (p.y < SEA_Y + 0.1) { p.falling = true; p.alive = false; p.place = P.filter(q => q.alive).length + 1; C.SFX.fall(); C.pop(`${p.name} 바다에 빠짐!`, '#' + COLORS[p.i].toString(16), 1); if (p.lastHit && t - p.lastHitT < 4) p.lastHit.kos++; feed(p, p.lastHit && t - p.lastHitT < 4 ? p.lastHit : null); continue; }
    if (Math.hypot(p.x - zoneC[0], p.z - zoneC[1]) > zoneR) { p.hp -= 7 * dt; p.lastHit = null; if (Math.random() < 0.3) C.burst(p.x, p.y + 0.8, p.z, 1, 0x9aff5a, 1); if (p.hp <= 0) ko(p, null); }
    for (let k = boxes.length - 1; k >= 0; k--) { const b = boxes[k]; if (!p.item && Math.hypot(b.x - p.x, b.z - p.z) < 0.9) { const keys = Object.keys(ITEMS); p.item = keys[Math.floor(Math.random() * keys.length)]; scene.remove(b.m); boxes.splice(k, 1); if (p === me) { C.SFX.good(); C.pop(`${ITEMS[p.item].icon} ${ITEMS[p.item].name}`, '#ffcf5a', 1); } } }
  }
  // 몸싸움: 돌진 중인 쪽이 경단으로 침
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j]; if (!a.alive || !b.alive) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 1.3 || d < 1e-3) continue;
    const nx = dx / d, nz = dz / d, push = (1.3 - d) / 2; a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
    const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    if (rel > 2) { if (a.dash > 0 && !(b.dash > 0)) hurt(b, 12, nx, nz, rel * 1.1, a); else if (b.dash > 0 && !(a.dash > 0)) hurt(a, 12, -nx, -nz, rel * 1.1, b); else { a.vx -= nx * rel * 0.6; a.vz -= nz * rel * 0.6; b.vx += nx * rel * 0.6; b.vz += nz * rel * 0.6; } }
  }
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; let dead = false;
    if (s.type === 'lob') { s.k += dt / 0.8; const ty = H(s.tx, s.tz); s.m.position.set(s.sx + (s.tx - s.sx) * s.k, s.sy + (ty - s.sy) * s.k + 0.5 + Math.sin(Math.min(1, s.k) * Math.PI) * 3.5, s.sz + (s.tz - s.sz) * s.k); if (s.k >= 1) { dead = true; const m = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), new THREE.MeshLambertMaterial({ color: 0x6a4a2a, transparent: true, opacity: 0.9 })); m.rotation.x = -Math.PI / 2; m.position.set(s.tx, ty + 0.08, s.tz); scene.add(m); puddles.push({ m, x: s.tx, z: s.tz, r: 1.5, life: 8, by: s.by }); C.noise(0.3, 0.2, 400); } }
    if (s.type === 'missile') { s.life -= dt; const tg = s.tg; if (!tg.alive) dead = true; else { const dx = tg.x - s.x, dy = tg.y + 0.6 - s.y, dz = tg.z - s.z, d = Math.hypot(dx, dy, dz); s.x += dx / d * 11 * dt; s.y += dy / d * 11 * dt; s.z += dz / d * 11 * dt; s.m.position.set(s.x, s.y, s.z); if (Math.random() < 0.6) C.burst(s.x, s.y, s.z, 1, 0xff9a4a, 0.5); if (d < 0.7) { hurt(tg, 20, dx / d, dz / d, 11, s.by); dead = true; } } if (s.life <= 0) dead = true; }
    if (dead) { scene.remove(s.m); shots.splice(i, 1); }
  }
  for (let i = puddles.length - 1; i >= 0; i--) { const q = puddles[i]; if ((q.life -= dt) <= 0) { scene.remove(q.m); puddles.splice(i, 1); } }
  for (const b of boxes) { b.m.rotation.y += dt * 2; b.m.position.set(b.x, H(b.x, b.z) + 0.6 + Math.sin(uiT * 3 + b.x) * 0.1, b.z); }
  placeAll(dt, false); camUpdate(dt);
  // HUD
  const live = P.filter(p => p.alive);
  $('alive').innerHTML = `남은 쇠똥구리 <b>${live.length}</b> / ${N}`;
  $('hhp').style.width = Math.max(0, me.hp) + '%'; $('hhpt').textContent = me.alive ? `${Math.ceil(Math.max(0, me.hp))}` : '관전 중';
  $('iSlot').innerHTML = me.item ? `<div class="big2">${ITEMS[me.item].icon}</div><b>${ITEMS[me.item].name}</b><small>클릭 / Shift</small>` : '<small>아이템 없음<br>노란 상자를 찾자</small>';
  $('dashC').style.setProperty('--k', Math.max(0, me.dashCD / 1.3));
  const zt = t < 60 ? `안개까지 ${Math.ceil(60 - t)}초` : zoneR > 6.5 ? '방귀 안개가 좁혀 오는 중' : '안개 최소';
  $('zone').textContent = zt; $('zone').classList.toggle('warn', me.alive && Math.hypot(me.x - zoneC[0], me.z - zoneC[1]) > zoneR);
  // 미니맵
  const S = 150 / (R_ISLAND * 2 + 8), cx = 75, cy = 75; minimap.clearRect(0, 0, 150, 150);
  minimap.fillStyle = '#5ab0d8'; minimap.fillRect(0, 0, 150, 150); minimap.fillStyle = '#8ac86a'; minimap.beginPath(); minimap.arc(cx, cy, (R_ISLAND - 3) * S, 0, 7); minimap.fill();
  for (const h of hazards) { minimap.fillStyle = '#' + HAZ[h.k].color.toString(16).padStart(6, '0'); minimap.beginPath(); minimap.arc(cx - h.x * S, cy - h.z * S, Math.max(1.5, h.r * S), 0, 7); minimap.fill(); }
  minimap.strokeStyle = '#7aff3a'; minimap.lineWidth = 2; minimap.beginPath(); minimap.arc(cx - zoneC[0] * S, cy - zoneC[1] * S, zoneR * S, 0, 7); minimap.stroke();
  minimap.fillStyle = '#ffcf5a'; for (const b of boxes) minimap.fillRect(cx - b.x * S - 1.5, cy - b.z * S - 1.5, 3, 3);
  for (const p of live) { minimap.fillStyle = '#' + COLORS[p.i].toString(16); minimap.beginPath(); minimap.arc(cx - p.x * S, cy - p.z * S, p === me ? 4.5 : 3, 0, 7); minimap.fill(); if (p === me) { minimap.strokeStyle = '#000'; minimap.lineWidth = 1.5; minimap.stroke(); } }
  $('mini').style.transform = `rotate(${camYaw * 180 / Math.PI + 180}deg)`;
  if (live.length <= 1 && mode === 'play') endRound();
  C.partsTick(dt);
});
function placeAll(dt, idle) {
  for (const p of P) {
    const vis = p.alive || (p.falling && p.y > SEA_Y - 3); p.g.visible = vis; p.ball.visible = vis; p.sh.visible = p.alive; p.tag.style.display = p.alive && mode !== 'over' && p !== me ? '' : 'none'; if (!vis) continue;
    const sink = p.stuck > 0 ? 0.35 : 0;
    p.g.position.set(p.x, p.y - sink, p.z); p.g.rotation.y += ((p.face - p.g.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 14);
    p.g.rotation.z = p.stun > 0 ? Math.sin(uiT * 30) * 0.2 : 0;
    const sp = Math.hypot(p.vx, p.vz); if (p.mx) p.mx.update(dt * (idle ? 0.2 : Math.min(2, 0.3 + sp / 3)) * (p.stuck > 0 ? 3 : 1));
    const bx = p.x + Math.sin(p.g.rotation.y) * 0.85, bz = p.z + Math.cos(p.g.rotation.y) * 0.85; p.ball.position.set(bx, Math.max(p.y, H(bx, bz)) + 0.5 - sink * 0.5, bz); p.ball.rotation.x += sp * dt / 0.5;
    p.sh.position.set(p.x, H(p.x, p.z) + 0.04, p.z);
    if (p !== me) { const v = new THREE.Vector3(p.x, p.y + 1.5, p.z).project(camera); const off = v.z > 1; p.tag.style.display = off || !p.alive || mode === 'over' ? 'none' : ''; p.tag.style.left = (v.x + 1) / 2 * innerWidth + 'px'; p.tag.style.top = (1 - v.y) / 2 * innerHeight + 'px'; p.tag.querySelector('i').style.width = Math.max(0, p.hp) + '%'; }
  }
}
window.G = { P, state: () => ({ mode, t: t.toFixed(1), alive: P.filter(p => p.alive).map(p => p.name + ':' + Math.ceil(p.hp) + (p.item || '')).join(','), zoneR: zoneR.toFixed(1), haz: hazards.length }), startMatch, shop, cam: m => { camMode = m; }, skip: s => { t = s; } };
