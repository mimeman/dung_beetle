// 똥파티 — 4마리가 경단을 들고 좁은 판 위에서 밀어내기. 마지막까지 남으면 승리, 진 쪽 장식을 전리품으로.
import * as C from '../common.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
const { THREE, scene, camera } = C;
const A = window.ASSETS || {};
const b64buf = d => { const s = atob(d.split(',')[1]); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
const texL = new THREE.TextureLoader(), tex = n => { const t = texL.load(A[n]); t.colorSpace = THREE.SRGBColorSpace; return t; };
const $ = id => document.getElementById(id);

C.setupWorld({ near: 30, far: 80, low: 0xf2c08a, top: 0x5a7ab8, light: 1.35, fog: 0xc8d0d8 });
// 물 (떨어지면 탈락)
const water = C.mesh(new THREE.PlaneGeometry(300, 300), 0x5a9ac8, { transparent: true, opacity: 0.85 }); water.rotation.x = -Math.PI / 2; water.position.y = -2.2;
if (A['palette.png']) { const pal = tex('palette.png'); for (const [n, k, size] of [['Tree_01.fbx', 14, 7], ['Tree_04.fbx', 10, 6], ['Rock_03.fbx', 10, 3]]) { const o = new FBXLoader().parse(b64buf(A[n]), ''); o.traverse(c => { if (c.isMesh) c.material = new THREE.MeshLambertMaterial({ map: pal }); }); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); o.scale.multiplyScalar(size / Math.max(s.x, s.y, s.z)); for (let i = 0; i < k; i++) { const c = o.clone(), a = Math.random() * 6.28, d = 26 + Math.random() * 20; c.position.set(Math.sin(a) * d, -2.4, Math.cos(a) * d); c.rotation.y = Math.random() * 6; scene.add(c); } } }

// ───────── 맵 3종: 모양 함수 inside(x, z, shrink) ─────────
const MAPS = [
  { name: '그루터기', desc: '둥근 나무 그루터기', color: 0xb08050, side: 0x6a4a2a, build: () => [new THREE.CylinderGeometry(9, 9.6, 3, 40)], inside: (x, z, s) => Math.hypot(x, z) < 9 * s },
  { name: '연잎 셋', desc: '물 위에 연잎 세 장 · 사이는 점프로', color: 0x6ab04a, side: 0x3a7a2a, pads: [[0, -4.5, 5.2], [-5.2, 4, 4.4], [5.2, 4, 4.4]], build() { return this.pads.map(([x, z, r]) => new THREE.CylinderGeometry(r, r, 0.4, 30).translate(x, 1.3, z)); }, inside(x, z, s) { return this.pads.some(([px, pz, r]) => Math.hypot(x - px, z - pz) < r * s); } },
  { name: '바위판', desc: '네모난 돌판 · 모서리가 위험', color: 0xa8a090, side: 0x6a6458, build: () => [new THREE.BoxGeometry(15, 3, 15)], inside: (x, z, s) => Math.abs(x) < 7.5 * s && Math.abs(z) < 7.5 * s },
];
const WEATHER = [
  { name: '맑음', desc: '평범한 날', fric: 6, wind: [0, 0] },
  { name: '비', desc: '바닥이 미끄러움 · 멈추기 어려움', fric: 3, wind: [0, 0] },
  { name: '돌풍', desc: '바람이 한쪽으로 계속 밈', fric: 5, wind: [0.7, 0.25] },
];
let map, weather, arena = new THREE.Group(); scene.add(arena);
function buildMap(m) { arena.clear(); for (const g of m.build()) { const top = new THREE.Mesh(g, [new THREE.MeshLambertMaterial({ color: m.side, flatShading: true }), new THREE.MeshLambertMaterial({ color: m.color, flatShading: true }), new THREE.MeshLambertMaterial({ color: m.side, flatShading: true })]); top.position.y = -1.5; arena.add(top); } }

// ───────── 쇠똥구리 4마리 ─────────
const COLORS = [0xffe0a0, 0xffb070, 0x90e0ff, 0xc8a0ff];
const HATS = ['🎩 실크햇', '🌼 꽃 화관', '🎀 리본', '👑 왕관', '🧢 야구모자', '🍄 버섯 모자'];
let beetleG = null;
const ballGeo = new THREE.IcosahedronGeometry(0.5, 2), ballMat = new THREE.MeshLambertMaterial({ map: A['DungBall_basecolor.JPEG'] ? tex('DungBall_basecolor.JPEG') : null, color: 0xd0a070, flatShading: true });
const P = []; // 참가자
function makeBug(i, name, bot) {
  const g = new THREE.Group(); scene.add(g); let mx = null, walk = null;
  if (beetleG) { const o = SkeletonUtils.clone(beetleG.scene); o.traverse(c => { if (c.isMesh) { c.material = new THREE.MeshLambertMaterial({ map: c.material.map, color: COLORS[i] }); c.frustumCulled = false; } }); const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); o.scale.multiplyScalar(1.35 / Math.max(s.x, s.y, s.z)); o.position.y = -new THREE.Box3().setFromObject(o).min.y; g.add(o); mx = new THREE.AnimationMixer(o); walk = mx.clipAction(beetleG.animations.find(a => a.name === 'walk')); walk.play(); }
  const ball = new THREE.Mesh(ballGeo, ballMat); scene.add(ball);
  const hat = HATS[(i * 2 + Math.floor(Math.random() * 2)) % HATS.length];
  const tag = document.createElement('div'); tag.className = 'tag'; tag.innerHTML = `${name}`; tag.style.color = '#' + COLORS[i].toString(16); document.body.appendChild(tag);
  const sh = C.blob(0.5);
  return { i, name, bot, g, mx, ball, tag, sh, hat, x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, face: 0, alive: true, dash: 0, dashCD: 0, stuck: 0, item: null, stun: 0, think: 0, mvx: 0, mvz: 0, falling: false, place: 0, hits: 0 };
}
const ITEMS = {
  bat: { name: '야구방망이', icon: '🏏', desc: '앞을 휘둘러 멀리 날림' },
  wet: { name: '물똥', icon: '💧', desc: '던지면 웅덩이 · 밟으면 3초 빠짐' },
  fart: { name: '방귀', icon: '💨', desc: '주변을 한 번에 밀어냄' },
  missile: { name: '똥 미사일', icon: '🚀', desc: '가까운 상대를 쫓아가 터짐' },
};
const boxes = [], puddles = [], shots = [];
const boxGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6), boxMat = new THREE.MeshLambertMaterial({ color: 0xffcf5a, emissive: 0x403000 });
function spawnBox() { for (let k = 0; k < 20; k++) { const x = (Math.random() - 0.5) * 16, z = (Math.random() - 0.5) * 16; if (map.inside(x, z, shrink * 0.8)) { const m = new THREE.Mesh(boxGeo, boxMat); m.position.set(x, 0.5, z); scene.add(m); boxes.push({ m, x, z }); return; } } }

// ───────── 판 흐름 ─────────
let mode = 'title', t = 0, shrink = 1, boxT = 3, round = 0, uiT = 0, me = null, matchNames = [], loot = [];
const BOTNAMES = ['굴리기장인', '경단러버', '냄새대장', '말똥구리99', '똥손아님', '데굴데굴', '쇠똥이', '풍뎅이형'];
function show(id) { for (const k of ['title', 'match', 'intro', 'over', 'shop']) $(k).classList.toggle('on', k === id); $('hudbox').classList.toggle('on', id === null); }
function startRound() {
  for (const p of P) { scene.remove(p.g, p.ball, p.sh); p.tag.remove(); } P.length = 0; for (const b of boxes) scene.remove(b.m); boxes.length = 0; for (const q of puddles) scene.remove(q.m); puddles.length = 0; for (const s of shots) scene.remove(s.m); shots.length = 0;
  round++; map = MAPS[Math.floor(Math.random() * MAPS.length)]; weather = WEATHER[Math.floor(Math.random() * WEATHER.length)]; buildMap(map);
  ['나', ...matchNames].forEach((n, i) => { const p = makeBug(i, n, i > 0); const a = i / 4 * 6.283 + 0.4; let r = 5; if (map.pads) { const pad = map.pads[i % 3]; p.x = pad[0] + (i === 3 ? 1.5 : 0); p.z = pad[1]; } else { p.x = Math.sin(a) * r; p.z = Math.cos(a) * r; } p.face = Math.atan2(-p.x, -p.z); P.push(p); });
  me = P[0]; t = 0; shrink = 1; boxT = 2; mode = 'intro'; show('intro');
  // 룰렛 연출
  let k = 0; const roll = setInterval(() => { $('iMap').textContent = MAPS[k % 3].name; $('iWea').textContent = WEATHER[(k * 2) % 3].name; C.SFX.pick(k % 12); if (++k > 14) { clearInterval(roll); $('iMap').textContent = map.name; $('iWea').textContent = weather.name; $('iDesc').textContent = `${map.desc} · ${weather.desc}`; C.SFX.good(); setTimeout(() => { let c = 3; const cd = () => { $('iCount').textContent = c || '밀어!'; C.SFX.pick(c ? 2 : 10); if (c-- > 0) setTimeout(cd, 600); else setTimeout(() => { $('iCount').textContent = ''; mode = 'play'; show(null); }, 400); }; cd(); }, 900); } }, 110);
  $('iDesc').textContent = ''; $('iRound').textContent = `라운드 ${round}`;
}
function startMatch() {
  show('match'); C.SFX.good(); matchNames = BOTNAMES.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  const slots = $('slots'); slots.innerHTML = ['나', ...matchNames].map((n, i) => `<div class="slot${i ? '' : ' in'}"><div class="ball" style="--c:#${COLORS[i].toString(16)}"></div><b>${i ? '찾는 중…' : n}</b></div>`).join('');
  let found = 0; const t0 = performance.now(); $('mstat').textContent = '똥 냄새를 맡고 상대를 찾는 중';
  const it = setInterval(() => { const sec = (performance.now() - t0) / 1000; $('mtime').textContent = `0:${String(Math.floor(sec)).padStart(2, '0')}`;
    if (found < 3 && sec > 1 + found * (0.6 + Math.random() * 0.8)) { found++; slots.children[found].classList.add('in'); slots.children[found].querySelector('b').textContent = matchNames[found - 1]; C.SFX.pick(found * 3); }
    if (found === 3) { clearInterval(it); $('mstat').textContent = '4마리 모임! 판을 고르는 중'; setTimeout(startRound, 1200); } }, 100);
  $('bCancel').onclick = () => { clearInterval(it); show('title'); };
}
function endRound() {
  mode = 'over'; const win = P.find(p => p.alive) || P[0]; const iWon = win === me;
  loot = iWon ? P.filter(p => p !== me).map(p => p.hat) : [];
  if (iWon) { const inv = JSON.parse(localStorage.dungLoot || '[]'); localStorage.dungLoot = JSON.stringify([...inv, ...loot]); }
  localStorage.dungCoin = +(localStorage.dungCoin || 0) + (iWon ? 30 : 5 + (4 - me.place) * 5);
  setTimeout(() => {
    $('overT').textContent = iWon ? '마지막까지 버텼다!' : `${win.name} 승리`; $('overS').textContent = iWon ? '진 상대의 장식을 전리품으로 가져옴' : '다음 판에서 되찾자';
    const order = [...P].sort((a, b) => (b.alive - a.alive) || (a.place - b.place));
    $('rank').innerHTML = order.map((p, k) => `<div class="rk${p === me ? ' me' : ''}"><em>${k + 1}</em><div class="ball" style="--c:#${COLORS[p.i].toString(16)}"></div><b>${p.name}</b><span>밀어낸 횟수 ${p.hits}</span></div>`).join('');
    $('loot').innerHTML = iWon ? '<h3>전리품</h3>' + loot.map(h => `<i>${h}</i>`).join('') : `<h3>잃은 장식</h3><i>${me.hat}</i><br><small>장식만 오가는 규칙 · 능력치에는 영향 없음</small>`;
    $('coin').textContent = `🪙 ${localStorage.dungCoin}`; show('over'); iWon ? C.SFX.win() : C.SFX.fall();
  }, 1200);
}
function openShop() {
  const inv = JSON.parse(localStorage.dungLoot || '[]');
  $('shopList').innerHTML = [['🎩 실크햇', 40], ['🌼 꽃 화관', 30], ['👑 왕관', 120], ['🕶 선글라스', 50], ['✨ 반짝 경단', 80], ['🌈 무지개 경단', 150]].map(([n, c]) => `<div class="card sm"><div class="big2">${n.split(' ')[0]}</div><b>${n.split(' ').slice(1).join(' ')}</b><em>🪙 ${c}</em></div>`).join('');
  $('inv').textContent = inv.length ? '내 장식: ' + inv.join(' · ') : '내 장식: 아직 없음 (판에서 이기면 상대 장식을 가져옴)'; $('coin2').textContent = `🪙 ${localStorage.dungCoin || 0}`; show('shop');
}
$('bPlay').onclick = startMatch; $('bShop').onclick = openShop; $('bShopBack').onclick = () => show('title');
$('bAgain').onclick = startRound; $('bLobby').onclick = () => { round = 0; for (const p of P) { scene.remove(p.g, p.ball, p.sh); p.tag.remove(); } P.length = 0; mode = 'title'; buildMap(MAPS[0]); show('title'); };
const AP = window.AP = { on: false };
const CAMS = [{ name: '파티 (전체 보기)', whole: true, back: 9, up: 10 }, { name: '젤다식 (가까운 3인칭)', back: 4.6, up: 2.6, ahead: 3, lookUp: 0.8, follow: true }, { name: '마리오식 (뒤 대각선)', back: 7, up: 5, ahead: 2, lookUp: 0.4, step: true }, { name: '마리오파티식 (높은 탑뷰)', whole: true, back: 6, up: 17 }];
let camMode = +(localStorage.ptCam || 0), camYaw = 0, camYawT = 0;
function camInput(dt) {
  if (C.pressed.KeyV) { camMode = (camMode + 1) % CAMS.length; localStorage.ptCam = camMode; C.pop('시점: ' + CAMS[camMode].name, '#fff4dc', 1); }
  const cv = CAMS[camMode];
  if (cv.whole) { if (C.pressed.KeyQ) camYawT += Math.PI / 2; if (C.pressed.KeyE) camYawT -= Math.PI / 2; }
  else if (cv.step) { if (C.pressed.KeyQ) camYawT += Math.PI / 4; if (C.pressed.KeyE) camYawT -= Math.PI / 4; }
  else { if (C.keys.KeyQ) camYawT += dt * 2; if (C.keys.KeyE) camYawT -= dt * 2; if (me.alive && (me.mvx || me.mvz)) { let d = ((me.face - camYawT + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (Math.abs(d) < 2.4) camYawT += d * Math.min(1, dt * 1.2); } }
  camYaw += (camYawT - camYaw) * Math.min(1, dt * 6);
}

// ───────── 행동 ─────────
function useItem(p) {
  const it = p.item; if (!it) return; p.item = null; const fx = Math.sin(p.face), fz = Math.cos(p.face);
  if (it === 'bat') { C.snd(500, 0.15, 'sawtooth', 0.08, 120); for (const q of P) if (q !== p && q.alive) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 2.4 && (dx * fx + dz * fz) / (d || 1) > 0.2) { knock(q, dx / d, dz / d, 17, p); C.pop('딱!', '#ffcf5a', 0.6); } } swing(p); }
  if (it === 'fart') { C.noise(0.6, 0.35, 260); ringFx(p.x, p.z, 3.2, 0x9aff5a); for (const q of P) if (q !== p && q.alive) { const dx = q.x - p.x, dz = q.z - p.z, d = Math.hypot(dx, dz); if (d < 3.2) knock(q, dx / (d || 1), dz / (d || 1), 11 * (1.2 - d / 4), p); } }
  if (it === 'wet') { const tg = nearestFoe(p); const tx = tg ? tg.x : p.x + fx * 5, tz = tg ? tg.z : p.z + fz * 5; const m = new THREE.Mesh(new THREE.SphereGeometry(0.25, 8, 6), new THREE.MeshLambertMaterial({ color: 0x7a5a3a })); scene.add(m); shots.push({ type: 'lob', m, sx: p.x, sz: p.z, tx, tz, k: 0, by: p }); }
  if (it === 'missile') { const tg = nearestFoe(p); if (tg) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), new THREE.MeshLambertMaterial({ color: 0xff9a4a, emissive: 0x402000 })); scene.add(m); shots.push({ type: 'missile', m, x: p.x, z: p.z, tg, life: 3, by: p }); C.snd(300, 0.2, 'triangle', 0.08, 700); } }
}
const nearestFoe = p => P.filter(q => q !== p && q.alive && !q.falling).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
function knock(q, nx, nz, f, by) { if (q.falling) return; q.vx += nx * f; q.vz += nz * f; q.stun = 0.35; q.lastHit = by; q.lastHitT = t; C.cam.shake = Math.max(C.cam.shake, 0.25); C.SFX.thump(); C.burst(q.x, 0.5, q.z, 6, 0x8a6a4a, 3); }
const fxs = [];
function ringFx(x, z, r, color) { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.8, r, 36), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.15, z); scene.add(m); fxs.push({ m, t: 0.4 }); }
function swing(p) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.15, 1.8).translate(0, 0, 0.9), new THREE.MeshLambertMaterial({ color: 0xc89a5a })); m.position.set(p.x, 0.6, p.z); scene.add(m); fxs.push({ m, t: 0.25, spin: p.face - 1.4, p }); }

function control(p, dt) {
  if (!p.bot && !AP.on) { const [mx, mz] = C.wasd(); const c = Math.cos(camYaw), sn = Math.sin(camYaw); p.mvx = mx * c + mz * sn; p.mvz = -mx * sn + mz * c; if (C.pressed.Space) tryDash(p); if (C.pressed.ShiftLeft || C.pressed.KeyF) useItem(p); return; }
  // 봇: 가장자리 피하고, 가까운 상대를 노림, 상자가 가까우면 먹으러 감
  p.think -= dt; if (p.think > 0) return; p.think = 0.15 + Math.random() * 0.15;
  let tx, tz; const foe = nearestFoe(p), box = boxes.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
  if (!p.item && box && Math.hypot(box.x - p.x, box.z - p.z) < 6) { tx = box.x; tz = box.z; } else if (foe) { tx = foe.x; tz = foe.z; } else { tx = 0; tz = 0; }
  let dx = tx - p.x, dz = tz - p.z; const d = Math.hypot(dx, dz) || 1; dx /= d; dz /= d;
  // 앞이 낭떠러지면 안쪽으로
  const edge = !map.inside(p.x + dx * 1.6 + p.vx * 0.35, p.z + dz * 1.6 + p.vz * 0.35, shrink) || !map.inside(p.x + p.vx * 0.5, p.z + p.vz * 0.5, shrink * 0.92);
  if (edge) { const c = map.pads ? map.pads.reduce((b, q) => Math.hypot(q[0] - p.x, q[1] - p.z) < Math.hypot(b[0] - p.x, b[1] - p.z) ? q : b) : [0, 0]; dx = c[0] - p.x; dz = c[1] - p.z; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l; }
  p.mvx = dx; p.mvz = dz;
  if (!edge && foe && Math.hypot(foe.x - p.x, foe.z - p.z) < 3 && Math.random() < 0.3) tryDash(p);
  if (p.item && foe && Math.hypot(foe.x - p.x, foe.z - p.z) < (p.item === 'bat' ? 2 : p.item === 'fart' ? 2.6 : 8) && Math.random() < 0.6) useItem(p);
  // 연잎: 다른 잎으로 점프
  if (map.pads && foe && !map.inside(p.x + dx * 2.5, p.z + dz * 2.5, shrink) && map.inside(foe.x, foe.z, shrink) && Math.random() < 0.3 && p.y === 0) { p.vy = 7; p.vx = dx * 7; p.vz = dz * 7; }
}
function tryDash(p) { if (p.dashCD > 0 || p.stuck > 0 || p.falling) return; p.dash = 0.28; p.dashCD = 1.4; p.vx += Math.sin(p.face) * 9; p.vz += Math.cos(p.face) * 9; C.snd(220, 0.12, 'triangle', 0.1, 90); }

new GLTFLoader().parse(b64buf(A['Beetle.glb']), '', g => { beetleG = g; buildMap(MAPS[0]); show('title'); });
C.help('W/A/S/D 이동 · Space 경단 돌진 (두 번: 점프) · Shift 아이템 · V 시점 바꾸기 · Q/E 카메라 돌리기');

C.run(dt => {
  uiT += dt;
  for (let i = fxs.length - 1; i >= 0; i--) { const f = fxs[i]; f.t -= dt; if (f.spin !== undefined) { f.m.position.set(f.p.x, 0.6, f.p.z); f.m.rotation.y = f.spin += dt * 14; } else { f.m.scale.multiplyScalar(1 + dt * 3); f.m.material.opacity = f.t; } if (f.t <= 0) { scene.remove(f.m); fxs.splice(i, 1); } }
  if (mode === 'title' || mode === 'match') { const a = uiT * 0.15; C.cam.pos.set(Math.sin(a) * 16, 9, Math.cos(a) * 16); C.cam.look.set(0, 0, 0); return; }
  if (mode === 'intro') { C.camFollow(dt, new THREE.Vector3(0, 0, -3), { back: 13, up: 13, ahead: 3, lookUp: 0, k: 3 }); placeAll(dt, true); return; }
  if (mode === 'over') { placeAll(dt, false); C.partsTick(dt); return; }
  t += dt;
  // 판이 줄어듦: 30초 이후 천천히
  if (t > 30) shrink = Math.max(0.45, 1 - (t - 30) / 90); arena.scale.set(shrink, 1, shrink);
  if ((boxT -= dt) <= 0) { boxT = 4 + Math.random() * 2; if (boxes.length < 4) spawnBox(); }
  for (const p of P) {
    if (!p.alive) continue; p.dashCD -= dt; p.dash -= dt; p.stun -= dt; p.stuck -= dt;
    control(p, dt);
    // 이중 점프 대신: 공중이 아니면 Space 두 번 연타로 점프
    if (!p.bot && !AP.on && C.pressed.Space && p.dash > 0.15 && p.y === 0) { p.vy = 7; }
    const ctrl = p.stun > 0 || p.stuck > 0 ? 0 : 1, sp = 5.2;
    if (p.mvx || p.mvz) p.face = Math.atan2(p.mvx, p.mvz) * 1 + 0;
    const fr = p.y > 0 ? 0.3 : weather.fric;
    p.vx += ((p.mvx * sp - p.vx) * Math.min(1, fr * dt)) * ctrl + weather.wind[0] * dt; p.vz += ((p.mvz * sp - p.vz) * Math.min(1, fr * dt)) * ctrl + weather.wind[1] * dt;
    if (p.stuck > 0) { p.vx *= 0.8; p.vz *= 0.8; }
    p.x += p.vx * dt; p.z += p.vz * dt;
    // 높이 · 낙하
    const on = map.inside(p.x, p.z, shrink);
    if (p.vy || p.y > 0 || !on) { p.vy -= 20 * dt; p.y += p.vy * dt; if (on && p.y <= 0 && p.vy < 0 && p.y > -0.5) { p.y = 0; p.vy = 0; } }
    if (!on && p.y < -0.6 && !p.falling) { p.falling = true; C.SFX.fall(); C.pop(`${p.name} 퐁당!`, '#' + COLORS[p.i].toString(16), 1); if (p.lastHit && t - p.lastHitT < 3) p.lastHit.hits++; }
    if (p.falling && p.y < -2.4) { p.alive = false; p.place = P.filter(q => q.alive).length + 1; C.burst(p.x, -2.2, p.z, 14, 0xffffff, 4); }
    // 상자
    for (let k = boxes.length - 1; k >= 0; k--) { const b = boxes[k]; if (!p.item && Math.hypot(b.x - p.x, b.z - p.z) < 0.8) { const keys = Object.keys(ITEMS); p.item = keys[Math.floor(Math.random() * keys.length)]; scene.remove(b.m); boxes.splice(k, 1); C.SFX.good(); if (p === me) C.pop(`${ITEMS[p.item].icon} ${ITEMS[p.item].name}`, '#ffcf5a', 1); } }
    // 웅덩이
    for (const q of puddles) if (Math.hypot(q.x - p.x, q.z - p.z) < q.r && p.y === 0 && p.stuck <= -1 && q.by !== p) { p.stuck = 3; C.pop(`${p.name} 다리가 빠졌다!`, '#c8a070', 1); C.snd(120, 0.4, 'sine', 0.2, 60); }
  }
  // 몸끼리 부딪힘: 돌진 중인 쪽이 경단으로 밀어냄
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j]; if (!a.alive || !b.alive || a.falling || b.falling) continue; const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz); if (d > 1.4 || d < 1e-3) continue;
    const nx = dx / d, nz = dz / d, push = (1.4 - d) / 2; a.x -= nx * push; a.z -= nz * push; b.x += nx * push; b.z += nz * push;
    const rel = (a.vx - b.vx) * nx + (a.vz - b.vz) * nz;
    if (rel > 0) { const ad = a.dash > 0, bd = b.dash > 0; const k = 1.15; if (ad && !bd) knock(b, nx, nz, rel * k, a); else if (bd && !ad) knock(a, -nx, -nz, rel * k, b); else { a.vx -= nx * rel * 0.6; a.vz -= nz * rel * 0.6; b.vx += nx * rel * 0.6; b.vz += nz * rel * 0.6; } }
  }
  // 발사체
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; let dead = false;
    if (s.type === 'lob') { s.k += dt / 0.7; s.m.position.set(s.sx + (s.tx - s.sx) * s.k, 0.5 + Math.sin(Math.min(1, s.k) * Math.PI) * 3, s.sz + (s.tz - s.sz) * s.k); if (s.k >= 1) { dead = true; const m = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), new THREE.MeshLambertMaterial({ color: 0x6a4a2a, transparent: true, opacity: 0.85 })); m.rotation.x = -Math.PI / 2; m.position.set(s.tx, 0.03, s.tz); scene.add(m); puddles.push({ m, x: s.tx, z: s.tz, r: 1.4, life: 7, by: s.by }); C.noise(0.3, 0.2, 400); } }
    if (s.type === 'missile') { s.life -= dt; const tg = s.tg; if (!tg.alive || tg.falling) dead = true; else { const dx = tg.x - s.x, dz = tg.z - s.z, d = Math.hypot(dx, dz); s.x += dx / d * 8 * dt; s.z += dz / d * 8 * dt; s.m.position.set(s.x, 0.7, s.z); C.burst(s.x, 0.7, s.z, 1, 0xff9a4a, 0.5); if (d < 0.6) { knock(tg, dx / d, dz / d, 12, s.by); dead = true; } } if (s.life <= 0) dead = true; }
    if (dead) { scene.remove(s.m); shots.splice(i, 1); }
  }
  for (let i = puddles.length - 1; i >= 0; i--) { const q = puddles[i]; if ((q.life -= dt) <= 0) { scene.remove(q.m); puddles.splice(i, 1); } }
  for (const b of boxes) { b.m.rotation.y += dt * 2; b.m.position.y = 0.5 + Math.sin(uiT * 3 + b.x) * 0.1; }
  placeAll(dt, false);
  // 카메라: 살아 있는 쪽 가운데
  const live = P.filter(p => p.alive); const cx = live.reduce((s, p) => s + p.x, 0) / (live.length || 1), cz = live.reduce((s, p) => s + p.z, 0) / (live.length || 1);
  camInput(dt); const cv = CAMS[camMode];
  if (cv.whole) C.camFollow(dt, new THREE.Vector3(cx * 0.6, 0, cz * 0.6 - 2), { back: cv.back, up: cv.up, ahead: 2, lookUp: 0, yaw: camYaw, k: 3 });
  else { const f = me.alive ? me : live[0]; C.camFollow(dt, new THREE.Vector3(f.x, Math.max(-1, f.y), f.z), { back: cv.back, up: cv.up, ahead: cv.ahead, lookUp: cv.lookUp, yaw: camYaw, k: 5 }); }
  // HUD
  $('pList').innerHTML = P.map(p => `<div class="pl${p.alive ? '' : ' out'}"><div class="ball" style="--c:#${COLORS[p.i].toString(16)}"></div>${p.name}${p.alive ? (p.item ? ' ' + ITEMS[p.item].icon : '') : ' · 탈락'}</div>`).join('');
  $('iSlot').innerHTML = me.item ? `<div class="big2">${ITEMS[me.item].icon}</div><b>${ITEMS[me.item].name}</b><small>Shift</small>` : '<small>아이템 없음</small>';
  $('wInfo').textContent = `${map.name} · ${weather.name}${shrink < 1 ? ' · 판이 줄어드는 중' : ''}`;
  $('dashC').style.setProperty('--k', Math.max(0, me.dashCD / 1.4));
  if (live.length <= 1 && mode === 'play') endRound();
  C.partsTick(dt);
});
function placeAll(dt, idle) {
  for (const p of P) {
    p.g.visible = p.alive; p.ball.visible = p.alive; p.sh.visible = p.alive && !p.falling; p.tag.style.display = p.alive && mode !== 'over' ? '' : 'none'; if (!p.alive) continue;
    const sink = p.stuck > 0 ? 0.35 : 0;
    p.g.position.set(p.x, p.y - sink, p.z); p.g.rotation.y += ((p.face - p.g.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 14);
    if (p.stun > 0) p.g.rotation.z = Math.sin(uiT * 30) * 0.2; else p.g.rotation.z = 0;
    const sp = Math.hypot(p.vx, p.vz); if (p.mx) p.mx.update(dt * (idle ? 0.2 : Math.min(2, 0.3 + sp / 3)) * (p.stuck > 0 ? 3 : 1));
    // 경단은 앞에 붙어서 굴러감 (크기 고정)
    const bx = p.x + Math.sin(p.g.rotation.y) * 0.9, bz = p.z + Math.cos(p.g.rotation.y) * 0.9; p.ball.position.set(bx, p.y + 0.5 - sink * 0.5, bz); p.ball.rotation.x += sp * dt / 0.5;
    p.sh.position.set(p.x, 0.02, p.z);
    const v = new THREE.Vector3(p.x, p.y + 1.4, p.z).project(camera); p.tag.style.left = (v.x + 1) / 2 * innerWidth + 'px'; p.tag.style.top = (1 - v.y) / 2 * innerHeight + 'px';
  }
}
window.G = { cam: m => { camMode = m; }, P, state: () => ({ mode, t: t.toFixed(1), map: map?.name, weather: weather?.name, alive: P.filter(p => p.alive).map(p => p.name + (p.item || '')).join(','), shrink: shrink.toFixed(2) }), startMatch, openShop };
