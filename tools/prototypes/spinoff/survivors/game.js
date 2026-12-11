// 똥 서바이버 — 경단(크기 고정)이 무기로 변한다. 적을 쓰러뜨리면 똥 조각, 모으면 레벨업. 5분 버티고 두꺼비 대장을 잡아라.
import * as C from '../common.js';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
const { THREE, scene, camera } = C;

// ───────── 에셋 (빌드 때 data URL로 들어간다) ─────────
const A = window.ASSETS || {};
const b64buf = d => { const s = atob(d.split(',')[1]); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
const texL = new THREE.TextureLoader();
const tex = n => { const t = texL.load(A[n]); t.colorSpace = THREE.SRGBColorSpace; return t; };
function fbx(n, texName, size) {
  const o = new FBXLoader().parse(b64buf(A[n]), ''); const t = tex(texName);
  o.traverse(c => { if (c.isMesh) { c.material = new THREE.MeshLambertMaterial({ map: t }); c.frustumCulled = false; } });
  const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()); o.scale.multiplyScalar(size / Math.max(sz.x, sz.y, sz.z));
  const b2 = new THREE.Box3().setFromObject(o); o.userData.lift = -b2.min.y; o.userData.cx = (b2.min.x + b2.max.x) / 2; o.userData.cz = (b2.min.z + b2.max.z) / 2;
  return o;
}
// 스킨 메시를 정적 지오메트리로 (인스턴싱용)
function staticGeo(o) { let g; o.updateMatrixWorld(true); o.traverse(c => { if (c.isMesh && !g) { g = c.geometry.clone(); g.applyMatrix4(c.matrixWorld); } }); g.deleteAttribute('skinIndex'); g.deleteAttribute('skinWeight'); return g; }

// ───────── 월드 ─────────
C.setupWorld({ near: 22, far: 60, low: 0xf2b27a, top: 0x3a4a8a, light: 1.3, fog: 0xb8a8a0 });
const ARENA = 60;
const ground = C.mesh(new THREE.PlaneGeometry(ARENA * 2, ARENA * 2, 60, 60), 0x86a856); ground.rotation.x = -Math.PI / 2;
{ const p = ground.geometry.attributes.position, c = []; for (let i = 0; i < p.count; i++) { p.setZ(i, (Math.sin(p.getX(i) * 0.3) + Math.cos(p.getY(i) * 0.27)) * 0.12); const k = 0.85 + Math.random() * 0.2; c.push(0.52 * k, 0.66 * k, 0.34 * k); } ground.geometry.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); ground.material = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true }); ground.geometry.computeVertexNormals(); }
const deco = [['Tree_01.fbx', 5, 14], ['Tree_04.fbx', 5, 12], ['Rock_01.fbx', 1.2, 20], ['Rock_03.fbx', 1.4, 16], ['Mushroom_01.fbx', 1.0, 22], ['Bush_01.fbx', 1.4, 22], ['Flowers_01.fbx', 0.7, 40], ['Grass_01.fbx', 0.6, 60], ['Stump_01.fbx', 1.1, 8]];
const solids = [];
for (const [n, size, count] of deco) {
  if (!A[n]) continue; const base = fbx(n, 'palette.png', size);
  for (let i = 0; i < count; i++) { const o = base.clone(); let x, z; do { x = (Math.random() - 0.5) * ARENA * 1.8; z = (Math.random() - 0.5) * ARENA * 1.8; } while (Math.hypot(x, z) < 6); o.position.set(x, o.userData.lift, z); o.rotation.y = Math.random() * 6; const s = 0.8 + Math.random() * 0.5; o.scale.multiplyScalar(s); scene.add(o); if (size >= 1.2) solids.push({ x, z, r: (n.startsWith('Tree') ? 0.5 : size * 0.4) * s }); }
}

// ───────── 플레이어 · 경단 ─────────
let beetleG = null; const player = new THREE.Group(); scene.add(player); let pMixer = null, pWalk = null, pIdle = null;
if (A['Beetle.glb']) new GLTFLoader().parse(b64buf(A['Beetle.glb']), '', g => {
  const o = g.scene; o.traverse(c => { if (c.isMesh) { c.frustumCulled = false; const m = c.material; c.material = new THREE.MeshLambertMaterial({ map: m.map }); } });
  const b = new THREE.Box3().setFromObject(o), sz = b.getSize(new THREE.Vector3()); o.scale.multiplyScalar(1.1 / Math.max(sz.x, sz.y, sz.z));
  const b2 = new THREE.Box3().setFromObject(o); o.position.y = -b2.min.y; player.add(o); beetleG = g;
  pMixer = new THREE.AnimationMixer(o); pWalk = pMixer.clipAction(g.animations.find(a => a.name === 'walk')); pIdle = pMixer.clipAction(g.animations.find(a => a.name === 'idle')); pWalk.play(); pIdle.play(); pWalk.weight = 0;
});
const P = { x: 0, z: 0, hp: 100, maxHp: 100, speed: 4.2, magnet: 2.6, dmg: 1, cd: 1, face: [0, 1], hurt: 0, lvl: 1, xp: 0, need: 6, inv: 0 };
const dungTex = tex('DungBall_basecolor.JPEG');
const ballMat = new THREE.MeshLambertMaterial({ map: dungTex, flatShading: true });
const BALL_R = 0.45; // 크기 고정
const ball = new THREE.Mesh(new THREE.IcosahedronGeometry(BALL_R, 2), ballMat); scene.add(ball);
const B = { x: 0, z: -0.9, vx: 0, vz: 0, roll: 0, dash: 0 };
const shadowP = C.blob(0.45), shadowB = C.blob(BALL_R);

// ───────── 적 ─────────
const MAXE = 320;
const wormGeo = A['Sworm.fbx'] ? (() => { const o = fbx('Sworm.fbx', 'worm.JPEG', 1.3); const g = staticGeo(o); g.translate(-o.userData.cx, o.userData.lift, -o.userData.cz); return g; })() : new THREE.CapsuleGeometry(0.12, 1, 4, 8);
const KINDS = {
  worm: { geo: wormGeo, mat: new THREE.MeshLambertMaterial({ map: A['worm.JPEG'] ? tex('worm.JPEG') : null, color: A['worm.JPEG'] ? 0xffffff : 0xb06a5a }), hp: 6, spd: 1.3, r: 0.35, dmg: 8, xp: 1 },
  ant: { geo: new THREE.IcosahedronGeometry(1, 0).scale(0.16, 0.12, 0.26).translate(0, 0.12, 0), mat: new THREE.MeshLambertMaterial({ color: 0x3a1a14, flatShading: true }), hp: 2, spd: 2.6, r: 0.22, dmg: 5, xp: 1 },
  fly: { geo: new THREE.IcosahedronGeometry(1, 0).scale(0.2, 0.16, 0.22).translate(0, 0.9, 0), mat: new THREE.MeshLambertMaterial({ color: 0x2a3a3a, flatShading: true }), hp: 3, spd: 3.4, r: 0.25, dmg: 6, xp: 2 },
};
for (const k in KINDS) { const K = KINDS[k]; K.im = new THREE.InstancedMesh(K.geo, K.mat, MAXE); K.im.count = 0; K.im.frustumCulled = false; K.im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(MAXE * 3).fill(1), 3); scene.add(K.im); }
const foes = [];
// 두꺼비 (정예 · 대장)
let toadBase = null, toadClips = [];
if (A['Toad.fbx']) { toadBase = fbx('Toad.fbx', 'Toad.jpg', 1.6); toadClips = toadBase.animations; }
const toads = [];
function spawnToad(boss) {
  if (!toadBase) return; const o = SkeletonUtils.clone(toadBase); const s = boss ? 3.2 : 1.4; o.scale.multiplyScalar(s); scene.add(o);
  const mixer = new THREE.AnimationMixer(o); const clip = toadClips.find(c => /idle/i.test(c.name)) || toadClips[0]; if (clip) mixer.clipAction(clip).play();
  const a = Math.random() * 6.28, d = 20;
  toads.push({ o, mixer, x: P.x + Math.sin(a) * d, z: P.z + Math.cos(a) * d, hp: boss ? 900 : 120, max: boss ? 900 : 120, boss, r: boss ? 1.6 : 0.8, hop: 0, tongue: 2.5, tg: null, lift: o.userData.lift * s, flash: 0 });
  C.pop(boss ? '두꺼비 대장이 나타났다!' : '두꺼비 등장!', boss ? '#ff8a7a' : '#ffd27a', 1.6); C.SFX.warn();
}
const tongueLine = new THREE.Line(new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(), new THREE.Vector3()]), new THREE.LineBasicMaterial({ color: 0xe06a8a })); scene.add(tongueLine); tongueLine.visible = false;

function spawn(kind) {
  if (foes.length >= MAXE * 2.5) return; const K = KINDS[kind]; const a = Math.random() * 6.28, d = 17 + Math.random() * 5;
  const lvlK = 1 + time / 90; foes.push({ kind, x: P.x + Math.sin(a) * d, z: P.z + Math.cos(a) * d, hp: K.hp * lvlK, spd: K.spd * (0.9 + Math.random() * 0.2), r: K.r, flash: 0, yaw: 0, ph: Math.random() * 6 });
}

// ───────── 똥 조각 (경험치) ─────────
const gemGeo = new THREE.IcosahedronGeometry(0.11, 0);
const gemIm = new THREE.InstancedMesh(gemGeo, new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, emissive: 0x3a2200 }), 600); gemIm.count = 0; gemIm.frustumCulled = false; gemIm.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(1800).fill(1), 3); scene.add(gemIm);
const gems = [];
const dropGem = (x, z, v) => { if (gems.length < 600) gems.push({ x, z, v, pull: false }); };

// ───────── 무기: 경단이 변한다 ─────────
const proj = [];
const fx = new THREE.Group(); scene.add(fx);
function pMesh(geo, color, emissive) { const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: dungTex, color, emissive: emissive ?? 0x000000, flatShading: true })); scene.add(m); return m; }
function trail(x, y, z, color, size = 0.08, life = 0.35) { const m = new THREE.Mesh(new THREE.SphereGeometry(size, 5, 4), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.8 })); m.position.set(x, y, z); m.userData = { t: life, T: life }; fx.add(m); }
function ring(x, z, r, color, life = 0.3) { const m = new THREE.Mesh(new THREE.RingGeometry(r * 0.85, r, 40), new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.7, side: THREE.DoubleSide })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.1, z); m.userData = { t: life, T: life, grow: true }; fx.add(m); }
const nearest = (x, z, maxD = 99) => { let best = null, bd = maxD; for (const f of foes) { const d = Math.hypot(f.x - x, f.z - z); if (d < bd) { bd = d; best = f; } } for (const t of toads) { const d = Math.hypot(t.x - x, t.z - z) - t.r; if (d < bd) { bd = d; best = t; } } return best; };
function hitAt(x, z, rad, dmg, knock = 0, once) {
  let n = 0;
  for (const f of foes) { if (f.hp <= 0 || (once && once.has(f))) continue; if (Math.hypot(f.x - x, f.z - z) < rad + f.r) { damage(f, dmg); if (knock) { const d = Math.hypot(f.x - x, f.z - z) || 1; f.x += (f.x - x) / d * knock; f.z += (f.z - z) / d * knock; } once && once.add(f); n++; } }
  for (const t of toads) { if (t.hp <= 0 || (once && once.has(t))) continue; if (Math.hypot(t.x - x, t.z - z) < rad + t.r) { damageToad(t, dmg); once && once.add(t); n++; } }
  return n;
}
const W = {
  missile: { name: '똥 미사일', desc: '가장 가까운 적을 쫓아가는 똥 덩어리', color: 0xff9a4a, lv: 0, t: 0, fire(L) {
    if ((this.t -= dt0) > 0) return; this.t = (1.1 - L * 0.08) * P.cd;
    for (let i = 0; i < 1 + Math.floor(L / 2); i++) { const tg = nearest(B.x, B.z, 9); if (!tg) return; const m = pMesh(new THREE.SphereGeometry(0.16, 8, 6), 0xffd0a0, 0x401800); m.position.set(B.x, 0.6, B.z); proj.push({ type: 'missile', m, x: B.x, z: B.z, y: 0.6, tg, spd: 9, dmg: (5 + L * 2.5) * P.dmg, life: 2.5, a: Math.random() * 6 }); }
    C.snd(300, 0.08, 'triangle', 0.06, 500);
  } },
  sword: { name: '똥 검', desc: '경단이 칼날로 늘어나 한 바퀴 휘두른다', color: 0xffd24a, lv: 0, t: 0, fire(L) {
    if ((this.t -= dt0) > 0) return; this.t = (2.2 - L * 0.15) * P.cd; const len = 1.6 + L * 0.35;
    const m = pMesh(new THREE.BoxGeometry(0.16, 0.12, len), 0xffe8a0, 0x604000); m.geometry.translate(0, 0, len / 2 + 0.3);
    proj.push({ type: 'sword', m, ang: Math.atan2(P.face[0], P.face[1]) - 1.2, sweep: 0, len, dmg: (10 + L * 4) * P.dmg, hit: new Set() }); C.snd(700, 0.15, 'sawtooth', 0.05, 200);
  } },
  bow: { name: '똥 활', desc: '보는 방향으로 관통하는 똥 화살', color: 0x8aff6a, lv: 0, t: 0, fire(L) {
    if ((this.t -= dt0) > 0) return; this.t = (1.3 - L * 0.08) * P.cd; const n = 1 + Math.floor((L - 1) / 1.5) * 1, base = Math.atan2(P.face[0], P.face[1]);
    for (let i = 0; i < n + (L >= 5 ? 2 : 0); i++) { const a = base + (i - (n - 1) / 2) * 0.18; const m = pMesh(new THREE.ConeGeometry(0.07, 0.7, 5).rotateX(Math.PI / 2), 0xd0ffb0, 0x1a5000); m.position.set(P.x, 0.5, P.z); m.rotation.y = a; proj.push({ type: 'bow', m, x: P.x, z: P.z, vx: Math.sin(a) * 15, vz: Math.cos(a) * 15, dmg: (7 + L * 3) * P.dmg, pierce: 1 + L, life: 1.2, hit: new Set() }); }
    C.snd(900, 0.06, 'square', 0.04, 400);
  } },
  needle: { name: '똥 바늘', desc: '사방으로 튀는 가시 똥', color: 0x6a3a2a, lv: 0, t: 0, fire(L) {
    if ((this.t -= dt0) > 0) return; this.t = (2.6 - L * 0.2) * P.cd; const n = 6 + L * 2;
    for (let i = 0; i < n; i++) { const a = i / n * 6.283 + Math.random() * 0.1; const m = pMesh(new THREE.ConeGeometry(0.04, 0.4, 4).rotateX(Math.PI / 2), 0x8a5a3a); m.position.set(B.x, 0.5, B.z); m.rotation.y = a; proj.push({ type: 'needle', m, x: B.x, z: B.z, vx: Math.sin(a) * 11, vz: Math.cos(a) * 11, dmg: (4 + L * 2) * P.dmg, life: 0.7 }); }
    C.noise(0.15, 0.1, 2000);
  } },
  orbit: { name: '궤도 똥', desc: '작은 똥이 몸 주위를 돈다', color: 0xc08aff, lv: 0, t: 0, balls: [], fire(L) {
    const n = 1 + L; while (this.balls.length < n) this.balls.push(pMesh(new THREE.SphereGeometry(0.2, 8, 6), 0xe8d0ff, 0x401860));
    const R = 1.6 + L * 0.2; this.a = (this.a || 0) + dt0 * (2.4 + L * 0.3);
    this.balls.forEach((m, i) => { const a = this.a + i / n * 6.283; m.position.set(P.x + Math.sin(a) * R, 0.5, P.z + Math.cos(a) * R); if (Math.random() < 0.3) trail(m.position.x, 0.5, m.position.z, 0xc08aff, 0.05, 0.25); hitAt(m.position.x, m.position.z, 0.25, (6 + L * 2) * P.dmg * dt0 * 4, 0.15); });
  } },
  gas: { name: '방귀 가스탄', desc: '던지면 터져서 초록 가스가 남는다', color: 0x9aff5a, lv: 0, t: 0, fire(L) {
    if ((this.t -= dt0) > 0) return; this.t = (3.2 - L * 0.25) * P.cd; const tg = nearest(P.x, P.z, 12); const tx = tg ? tg.x : P.x + (Math.random() - 0.5) * 8, tz = tg ? tg.z : P.z + (Math.random() - 0.5) * 8;
    const m = pMesh(new THREE.SphereGeometry(0.2, 8, 6), 0xc0ff90, 0x204000); proj.push({ type: 'lob', m, sx: B.x, sz: B.z, tx, tz, t: 0, T: 0.7, L });
  } },
};
const PASSIVE = [
  { id: 'spd', name: '다리 근육', desc: '이동 속도 +12%', f: () => P.speed *= 1.12 },
  { id: 'mag', name: '끈적 자석', desc: '똥 조각 흡수 범위 +40%', f: () => P.magnet *= 1.4 },
  { id: 'hp', name: '단단한 등껍질', desc: '최대 체력 +25, 회복', f: () => { P.maxHp += 25; P.hp = P.maxHp; } },
  { id: 'dmg', name: '지독한 냄새', desc: '모든 똥 공격력 +15%', f: () => P.dmg *= 1.15 },
  { id: 'cd', name: '빠른 소화', desc: '모든 똥 공격 쿨타임 -10%', f: () => P.cd *= 0.9 },
];
W.missile.lv = 1;

function damage(f, d) { f.hp -= d; f.flash = 0.12; if (f.hp <= 0) kill(f); }
function kill(f) { kills++; const K = KINDS[f.kind]; dropGem(f.x, f.z, K.xp); C.burst(f.x, 0.3, f.z, 4, 0x6a4a2a, 2.5); if (kills % 25 === 0) C.pop(`${kills}마리!`, '#ffd27a', 0.7); }
function damageToad(t, d) { t.hp -= d; t.flash = 0.12; if (t.hp <= 0 && !t.dead) { t.dead = true; scene.remove(t.o); for (let i = 0; i < (t.boss ? 40 : 10); i++) dropGem(t.x + (Math.random() - 0.5) * 3, t.z + (Math.random() - 0.5) * 3, 3); C.burst(t.x, 0.6, t.z, 20, 0x6a8a3a, 5); C.SFX.win(); C.cam.shake = 0.6; if (t.boss) win(); } }

// ───────── 레벨업 ─────────
const panel = document.createElement('div'); panel.className = 'lvpanel'; panel.style.cssText = 'display:none'; document.body.appendChild(panel);
let choosing = null, passives = {};
function levelUp() {
  P.lvl++; C.SFX.win(); const opts = [];
  const owned = Object.keys(W).filter(k => W[k].lv > 0);
  for (const k of Object.keys(W)) { const w = W[k]; if (w.lv > 0 && w.lv < 6) opts.push({ k, w, up: true }); else if (w.lv === 0 && owned.length < 5) opts.push({ k, w, up: false }); }
  for (const p of PASSIVE) if ((passives[p.id] || 0) < 5) opts.push({ p });
  opts.sort(() => Math.random() - 0.5); choosing = opts.slice(0, 3);
  panel.innerHTML = '<div class="lvT">레벨 업!<small>경단을 무엇으로 바꿀까</small></div>' + choosing.map((o, i) => {
    const c = o.w ? '#' + o.w.color.toString(16).padStart(6, '0') : '#9fe08a';
    const t = o.w ? `<b>${o.w.name}</b><em>${o.up ? `Lv ${o.w.lv} → ${o.w.lv + 1}` : '새 무기'}</em><p>${o.w.desc}</p>` : `<b>${o.p.name}</b><em>패시브 Lv ${(passives[o.p.id] || 0) + 1}</em><p>${o.p.desc}</p>`;
    return `<div class="card" data-i="${i}" style="--c:${c};animation-delay:${i * 0.08}s"><div class="key">${i + 1}</div><div class="ball big"></div>${t}</div>`;
  }).join('');
  panel.style.display = 'flex'; panel.querySelectorAll('[data-i]').forEach(e => e.onclick = () => choose(+e.dataset.i));
}
function choose(i) { const o = choosing[i]; if (o.w) { o.w.lv++; C.pop(`${o.w.name} Lv ${o.w.lv}`, '#' + o.w.color.toString(16).padStart(6, '0')); } else { o.p.f(); passives[o.p.id] = (passives[o.p.id] || 0) + 1; C.pop(o.p.name, '#9fffa0'); } choosing = null; panel.style.display = 'none'; }

// ───────── 루프 ─────────
let time = 0, kills = 0, spawnT = 0, dt0 = 0, done = false, toadT = 55, bossOut = false, rollCD = 0;
const END = 300;
const $ = id => document.getElementById(id);
const show = id => { for (const k of ['title', 'match', 'pause', 'over']) $(k).classList.toggle('on', k === id); $('hudbox').classList.toggle('on', id === null || id === 'pause'); };
function over(ok) { done = true; C.SFX[ok ? 'win' : 'fall'](); setTimeout(() => { $('overT').textContent = ok ? '두꺼비 대장 격파!' : '쓰러졌다…'; $('overS').textContent = ok ? '똥 하나로 여기까지 왔다' : '그래도 똥은 굴러간다';
  const best = Math.max(+(localStorage.dungBest || 0), Math.floor(time)); localStorage.dungBest = best;
  $('overStats').innerHTML = [['버틴 시간', `${Math.floor(time / 60)}:${String(Math.floor(time % 60)).padStart(2, '0')}`], ['처치', kills], ['레벨', P.lvl], ['주운 똥', gotDung], ['최고 기록', `${Math.floor(best / 60)}:${String(best % 60).padStart(2, '0')}`]].map(([a, b]) => `<div><span>${a}</span><b>${b}</b></div>`).join('')
  + `<div class="wl">${Object.values(W).filter(w => w.lv).map(w => `<i style="--c:#${w.color.toString(16).padStart(6, '0')}">${w.name} ${w.lv}</i>`).join('')}</div>`; show('over'); }, 900); }
const win = () => over(true), lose = () => over(false);
let hudW = ''; let mode = 'title', gotDung = 0, uiT = 0, paused = false;
const allies = [];
const NAMES = ['굴리기장인', '경단러버', '냄새대장', '말똥구리99', '똥손아님', '데굴데굴', '쇠똥이', '풍뎅이형'];
const COLORS = [0xffb070, 0x90e0ff, 0xc8a0ff];
function addAlly(i, name) {
  if (!beetleG) return; const o = SkeletonUtils.clone(beetleG.scene); const g = new THREE.Group(); g.add(o); o.scale.copy(player.children[0].scale); o.position.copy(player.children[0].position);
  o.traverse(c => { if (c.isMesh) { c.material = c.material.clone(); c.material.color.setHex(COLORS[i]); c.frustumCulled = false; } }); scene.add(g);
  const mx = new THREE.AnimationMixer(o); const w = mx.clipAction(beetleG.animations.find(a => a.name === 'walk')); w.play();
  const tag = document.createElement('div'); tag.className = 'tag'; tag.textContent = name; tag.style.color = '#' + COLORS[i].toString(16); document.body.appendChild(tag);
  allies.push({ g, mx, x: P.x + (i - 1) * 2, z: P.z - 1.5, a: i * 2.1, t: Math.random(), tag, face: 0 });
}
function startGame(n) {
  for (let i = 0; i < n; i++) addAlly(i, matchNames[i]); mode = 'play'; show(null); P.inv = 2;
  C.banner(n ? `${n + 1}마리 함께 출발<br><span>경단이 무기가 된다 · 5분 버텨라</span>` : '똥 서바이버<br><span>경단이 무기가 된다 · 5분 버텨라</span>', 3);
}
let matchNames = [], matchTimer = null;
function startMatch() {
  show('match'); C.SFX.good(); matchNames = NAMES.slice().sort(() => Math.random() - 0.5).slice(0, 3);
  const slots = $('slots'); slots.innerHTML = ['나', ...matchNames].map((n, i) => `<div class="slot${i ? '' : ' in'}"><div class="ball" style="--c:#${i ? COLORS[i - 1].toString(16) : 'e8c890'}"></div><b>${i ? '찾는 중…' : n}</b></div>`).join('');
  let found = 0, t0 = performance.now(); $('mstat').textContent = '똥 냄새를 맡고 동료를 찾는 중';
  clearInterval(matchTimer); matchTimer = setInterval(() => {
    const sec = (performance.now() - t0) / 1000; $('mtime').textContent = `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
    if (found < 3 && sec > 1.2 + found * (0.8 + Math.random() * 0.9)) { found++; const el = slots.children[found]; el.classList.add('in'); el.querySelector('b').textContent = matchNames[found - 1]; C.SFX.pick(found * 3); }
    if (found === 3 && !$('match').dataset.go) { $('match').dataset.go = 1; $('mstat').textContent = '매칭 완료! 곧 시작'; let k = 3; const cd = () => { $('mcount').textContent = k || '굴려!'; C.SFX.pick(k ? 2 : 10); if (k-- > 0) setTimeout(cd, 700); else setTimeout(() => { clearInterval(matchTimer); delete $('match').dataset.go; $('mcount').textContent = ''; startGame(3); }, 500); }; cd(); }
  }, 100);
}
$('bSolo').onclick = () => { C.SFX.good(); startGame(0); };
$('bMatch').onclick = startMatch;
$('bCancel').onclick = () => { clearInterval(matchTimer); delete $('match').dataset.go; $('mcount').textContent = ''; show('title'); };
$('bShop').onclick = () => C.pop('상점은 준비 중', '#e8c890', 1);
$('bResume').onclick = () => { paused = false; show(null); };
$('bQuit').onclick = $('bLobby').onclick = () => location.reload();
$('bAgain').onclick = () => { location.hash = 'solo'; location.reload(); };
$('best').textContent = localStorage.dungBest ? `최고 기록 ${Math.floor(localStorage.dungBest / 60)}:${String(localStorage.dungBest % 60).padStart(2, '0')}` : '';
show('title'); if (location.hash === '#solo') { history.replaceState(null, '', location.pathname); setTimeout(() => startGame(0), 300); }
const AP = window.AP = { on: false };
// 시점 3종: V로 바꿈 · Q/E로 돌림
const CAMS = [{ name: '쿼터뷰 (위에서)', back: 9, up: 11, ahead: 1.5, lookUp: 0 }, { name: '젤다식 (가까운 3인칭)', back: 4.6, up: 2.6, ahead: 3, lookUp: 0.8, follow: true }, { name: '마리오식 (뒤 대각선)', back: 7, up: 5, ahead: 2, lookUp: 0.4, step: true }];
let camMode = +(localStorage.svCam || 0), camYaw = 0, camYawT = 0;
function camInput(dt, mx, mz) {
  if (C.pressed.KeyV) { camMode = (camMode + 1) % CAMS.length; localStorage.svCam = camMode; C.pop('시점: ' + CAMS[camMode].name, '#fff4dc', 1); if (!camMode) camYawT = 0; }
  const cv = CAMS[camMode]; if (!camMode) { camYawT = 0; }
  else if (cv.step) { if (C.pressed.KeyQ) camYawT += Math.PI / 4; if (C.pressed.KeyE) camYawT -= Math.PI / 4; }
  else { if (C.keys.KeyQ) camYawT += dt * 2; if (C.keys.KeyE) camYawT -= dt * 2; if (mx || mz) { const f = Math.atan2(mx, mz); let d = ((f - camYawT + Math.PI * 3) % (Math.PI * 2)) - Math.PI; if (Math.abs(d) < 2.4) camYawT += d * Math.min(1, dt * 1.2); } }
  camYaw += (camYawT - camYaw) * Math.min(1, dt * 6);
}
C.help('W/A/S/D 이동 · Space 경단 돌진 · 무기는 자동 · 레벨업 1/2/3 · V 시점 바꾸기 · Q/E 카메라 돌리기 · Esc 일시정지');
const tmp = new THREE.Object3D(), col = new THREE.Color();

C.run(dt => {
  dt0 = dt; uiT += dt;
  if (mode !== 'play') { const a = uiT * 0.25; C.cam.pos.set(Math.sin(a) * 4.2, 2.2, Math.cos(a) * 4.2); C.cam.look.set(0, 0.5, 0); player.rotation.y = 0.6; if (pMixer) { pIdle.weight = 1; pWalk.weight = 0; pMixer.update(dt); } ball.position.set(0.9, BALL_R, 0.3); return; }
  if (done) { C.partsTick(dt); return; }
  if (C.pressed.Escape && !choosing) { paused = !paused; show(paused ? 'pause' : null); }
  if (paused) return;
  if (choosing) { for (const [k, i] of [['Digit1', 0], ['Digit2', 1], ['Digit3', 2]]) if (C.pressed[k]) choose(i); if (AP.on) choose(autoPick()); return; }
  time += dt;
  // 이동
  let [mx, mz] = C.wasd(); if (AP.on) [mx, mz] = autoMove(); else if (mx || mz) { const c = Math.cos(camYaw), s = Math.sin(camYaw); [mx, mz] = [mx * c + mz * s, -mx * s + mz * c]; }
  camInput(dt, mx, mz);
  if (mx || mz) { P.face = [mx, mz]; const nx = P.x + mx * P.speed * dt, nz = P.z + mz * P.speed * dt; if (!solids.some(s => Math.hypot(nx - s.x, nz - s.z) < s.r + 0.3)) { P.x = nx; P.z = nz; } }
  P.x = Math.max(-ARENA + 2, Math.min(ARENA - 2, P.x)); P.z = Math.max(-ARENA + 2, Math.min(ARENA - 2, P.z));
  // 경단: 평소엔 뒤를 따라 굴러오고, Space면 앞으로 돌진
  rollCD -= dt;
  if ((C.pressed.Space || (AP.on && rollCD <= 0 && nearest(P.x, P.z, 4))) && rollCD <= 0) { B.dash = 0.45; B.vx = P.face[0] * 16; B.vz = P.face[1] * 16; B.x = P.x + P.face[0] * 0.6; B.z = P.z + P.face[1] * 0.6; rollCD = 2.2 * P.cd; B.hit = new Set(); C.SFX.thump(); C.cam.shake = 0.2; }
  if (B.dash > 0) { B.dash -= dt; B.x += B.vx * dt; B.z += B.vz * dt; hitAt(B.x, B.z, BALL_R + 0.2, 25 * P.dmg, 1.2, B.hit); if (Math.random() < 0.6) trail(B.x, 0.2, B.z, 0x8a6a4a, 0.12, 0.4); if (B.dash <= 0) ring(B.x, B.z, 1.4, 0xffd27a); }
  else { const tx = P.x - P.face[0] * 0.95, tz = P.z - P.face[1] * 0.95; B.vx = (tx - B.x) * 8; B.vz = (tz - B.z) * 8; B.x += B.vx * dt; B.z += B.vz * dt; }
  const bsp = Math.hypot(B.vx, B.vz); if (bsp > 0.01) ball.rotateOnWorldAxis(new THREE.Vector3(B.vz, 0, -B.vx).normalize(), bsp * dt / BALL_R);
  ball.position.set(B.x, BALL_R, B.z); shadowB.position.set(B.x, 0.03, B.z);
  // 무기
  for (const k in W) if (W[k].lv > 0) W[k].fire(W[k].lv);
  for (let i = proj.length - 1; i >= 0; i--) {
    const p = proj[i]; let dead = false;
    if (p.type === 'missile') { if (p.tg && p.tg.hp > 0) { const dx = p.tg.x - p.x, dz = p.tg.z - p.z, d = Math.hypot(dx, dz) || 1; p.x += dx / d * p.spd * dt; p.z += dz / d * p.spd * dt; } else { p.tg = nearest(p.x, p.z, 10); if (!p.tg) p.life = 0; } p.a += dt * 12; p.m.position.set(p.x, 0.55 + Math.sin(p.a) * 0.05, p.z); trail(p.x, 0.55, p.z, 0xff9a4a, 0.07, 0.3); if (hitAt(p.x, p.z, 0.2, p.dmg)) { dead = true; C.burst(p.x, 0.5, p.z, 5, 0xff9a4a, 2); } }
    else if (p.type === 'sword') { p.sweep += dt * 9; const a = p.ang + p.sweep; p.m.position.set(P.x, 0.5, P.z); p.m.rotation.y = a; const tipx = P.x + Math.sin(a), tipz = P.z + Math.cos(a); for (let s = 0.5; s <= p.len; s += 0.4) hitAt(P.x + Math.sin(a) * s, P.z + Math.cos(a) * s, 0.3, p.dmg, 0.5, p.hit); if (Math.random() < 0.8) trail(P.x + Math.sin(a) * p.len, 0.5, P.z + Math.cos(a) * p.len, 0xffd24a, 0.1, 0.25); if (p.sweep > 6.4) dead = true; }
    else if (p.type === 'bow' || p.type === 'needle') { p.x += p.vx * dt; p.z += p.vz * dt; p.m.position.set(p.x, 0.5, p.z); if (p.type === 'bow' && Math.random() < 0.7) trail(p.x, 0.5, p.z, 0x8aff6a, 0.05, 0.2); const n = hitAt(p.x, p.z, 0.2, p.dmg, 0.2, p.hit); if (n && p.type === 'needle') dead = true; if (n && p.type === 'bow' && --p.pierce <= 0) dead = true; if ((p.life -= dt) <= 0) dead = true; }
    else if (p.type === 'lob') { p.t += dt; const k = p.t / p.T; p.m.position.set(p.sx + (p.tx - p.sx) * k, 0.4 + Math.sin(k * Math.PI) * 2.2, p.sz + (p.tz - p.sz) * k); if (k >= 1) { dead = true; const R = 1.6 + p.L * 0.3, m = new THREE.Mesh(new THREE.CylinderGeometry(R, R, 0.5, 20, 1, true), new THREE.MeshBasicMaterial({ color: 0x9aff5a, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })); m.position.set(p.tx, 0.25, p.tz); scene.add(m); proj.push({ type: 'cloud', m, x: p.tx, z: p.tz, R, life: 2.5 + p.L * 0.4, dmg: (8 + p.L * 3) * P.dmg }); C.noise(0.5, 0.2, 300); C.cam.shake = 0.15; } }
    else if (p.type === 'cloud') { p.life -= dt; p.m.material.opacity = Math.min(0.35, p.life) * (0.8 + 0.2 * Math.sin(time * 8)); hitAt(p.x, p.z, p.R, p.dmg * dt); if (Math.random() < 0.4) trail(p.x + (Math.random() - 0.5) * p.R * 1.6, 0.2 + Math.random() * 0.6, p.z + (Math.random() - 0.5) * p.R * 1.6, 0x9aff5a, 0.12, 0.6); if (p.life <= 0) dead = true; }
    if (p.life !== undefined && p.type !== 'cloud' && (p.life -= p.type === 'missile' ? dt : 0) <= 0 && p.type === 'missile') dead = true;
    if (dead) { scene.remove(p.m); proj.splice(i, 1); }
  }
  // 이펙트
  for (let i = fx.children.length - 1; i >= 0; i--) { const m = fx.children[i], u = m.userData; u.t -= dt; m.material.opacity = Math.max(0, u.t / u.T) * 0.8; if (u.grow) m.scale.setScalar(1 + (1 - u.t / u.T) * 0.8); else m.scale.setScalar(u.t / u.T); if (u.t <= 0) fx.remove(m); }
  // 스폰: 시간이 갈수록 많고 다양하게
  spawnT -= dt; const rate = Math.max(0.03, 0.55 - time / 300);
  while (spawnT <= 0) { spawnT += rate; const r = Math.random(); spawn(time < 30 ? 'worm' : r < 0.45 ? 'ant' : r < 0.8 ? 'worm' : time > 90 ? 'fly' : 'ant'); }
  if (time > 45 && Math.random() < dt * 0.25) for (let i = 0; i < 18; i++) spawn('ant'); // 개미 떼
  toadT -= dt; if (toadT <= 0 && time < 230) { spawnToad(false); toadT = 50; }
  if (time > 240 && !bossOut) { bossOut = true; spawnToad(true); C.banner('두꺼비 대장<br><span>쓰러뜨리면 승리</span>', 3); }
  // 적 이동 · 충돌
  P.hurt -= dt; P.inv -= dt;
  const counts = { worm: 0, ant: 0, fly: 0 };
  for (let i = foes.length - 1; i >= 0; i--) {
    const f = foes[i]; if (f.hp <= 0) { foes.splice(i, 1); continue; }
    const dx = P.x - f.x, dz = P.z - f.z, d = Math.hypot(dx, dz) || 1; f.ph += dt * 8;
    let vx = dx / d * f.spd, vz = dz / d * f.spd; if (f.kind === 'fly') { vx += Math.sin(f.ph) * 2; vz += Math.cos(f.ph * 1.3) * 2; }
    if (f.kind === 'worm') { const k = 0.6 + 0.4 * Math.max(0, Math.sin(f.ph * 0.5)); vx *= k; vz *= k; }
    f.x += vx * dt; f.z += vz * dt; f.yaw = Math.atan2(vx, vz);
    if (d > 30) { foes.splice(i, 1); continue; }
    // 경단에 막힌다
    const bd = Math.hypot(f.x - B.x, f.z - B.z); if (bd < BALL_R + f.r) { f.x = B.x + (f.x - B.x) / bd * (BALL_R + f.r); f.z = B.z + (f.z - B.z) / bd * (BALL_R + f.r); }
    if (d < 0.4 + f.r && P.inv <= 0) { P.hp -= KINDS[f.kind].dmg; P.inv = 0.5; P.hurt = 0.3; C.SFX.hit(); C.cam.shake = 0.25; if (P.hp <= 0) { lose(); return; } }
    f.flash -= dt;
  }
  // 겹침 풀기 (간단)
  for (let i = 0; i < foes.length; i += 2) { const a = foes[i]; for (let j = i + 1; j < Math.min(foes.length, i + 12); j++) { const b = foes[j], dx = a.x - b.x, dz = a.z - b.z, d = Math.hypot(dx, dz); const m = a.r + b.r; if (d < m && d > 1e-3) { const k = (m - d) / 2 / d; a.x += dx * k; a.z += dz * k; b.x -= dx * k; b.z -= dz * k; } } }
  for (const f of foes) {
    const K = KINDS[f.kind], n = counts[f.kind]++; if (n >= MAXE) continue;
    tmp.position.set(f.x, f.kind === 'fly' ? Math.sin(f.ph * 2) * 0.1 : 0, f.z); tmp.rotation.set(0, f.yaw, f.kind === 'worm' ? Math.sin(f.ph) * 0.15 : 0); tmp.scale.setScalar(1); tmp.updateMatrix(); K.im.setMatrixAt(n, tmp.matrix);
    col.setRGB(1, 1, 1); if (f.flash > 0) col.setRGB(3, 3, 3); K.im.setColorAt(n, col);
  }
  for (const k in KINDS) { KINDS[k].im.count = Math.min(MAXE, counts[k]); KINDS[k].im.instanceMatrix.needsUpdate = true; if (KINDS[k].im.instanceColor) KINDS[k].im.instanceColor.needsUpdate = true; }
  // 두꺼비
  tongueLine.visible = false;
  for (let i = toads.length - 1; i >= 0; i--) {
    const t = toads[i]; if (t.dead) { toads.splice(i, 1); continue; } t.mixer.update(dt);
    const dx = P.x - t.x, dz = P.z - t.z, d = Math.hypot(dx, dz) || 1; t.hop -= dt; t.tongue -= dt;
    if (t.hop <= 0 && d > 3) { t.hop = t.boss ? 1.6 : 1.2; t.jx = dx / d * (t.boss ? 2.4 : 1.8); t.jz = dz / d * (t.boss ? 2.4 : 1.8); t.jt = 0.45; }
    if (t.jt > 0) { t.jt -= dt; t.x += t.jx * dt / 0.45; t.z += t.jz * dt / 0.45; }
    const hy = t.jt > 0 ? Math.sin((1 - t.jt / 0.45) * Math.PI) * (t.boss ? 1.4 : 0.7) : 0;
    if (t.tongue <= 0 && d < (t.boss ? 9 : 6)) { t.tg = { x: P.x, z: P.z, t: 0.6 }; t.tongue = t.boss ? 2.2 : 3.2; C.SFX.warn(); }
    if (t.tg) { t.tg.t -= dt; const k = t.tg.t > 0.3 ? (0.6 - t.tg.t) / 0.3 : t.tg.t / 0.3; const ex = t.x + (t.tg.x - t.x) * k, ez = t.z + (t.tg.z - t.z) * k; tongueLine.visible = true; tongueLine.geometry.setFromPoints([new THREE.Vector3(t.x, t.r * 0.6, t.z), new THREE.Vector3(ex, 0.4, ez)]); if (Math.hypot(ex - P.x, ez - P.z) < 0.5 && P.inv <= 0) { P.hp -= t.boss ? 22 : 14; P.inv = 0.8; C.SFX.hit(); C.cam.shake = 0.5; C.pop('혀에 맞았다!', '#ff8a9a', 0.8); if (P.hp <= 0) { lose(); return; } } if (t.tg.t <= 0) t.tg = null; }
    if (d < t.r + 0.3 && P.inv <= 0) { P.hp -= 12; P.inv = 0.6; C.SFX.hit(); if (P.hp <= 0) { lose(); return; } }
    t.o.position.set(t.x, t.lift + hy, t.z); t.o.rotation.y = Math.atan2(dx, dz);
    t.flash -= dt; t.o.traverse(c => { if (c.isMesh) c.material.emissive?.setRGB(t.flash > 0 ? 0.6 : 0, t.flash > 0 ? 0.6 : 0, t.flash > 0 ? 0.6 : 0); });
  }
  // 똥 조각
  let gi = 0;
  for (let i = gems.length - 1; i >= 0; i--) {
    const g = gems[i]; let cx = P.x, cz = P.z, d = Math.hypot(P.x - g.x, P.z - g.z);
    for (const al of allies) { const e = Math.hypot(al.x - g.x, al.z - g.z); if (e < d) { d = e; cx = al.x; cz = al.z; } } // 동료가 주운 똥도 같이 오름 (경험치 공유)
    if (d < P.magnet) g.pull = true; if (g.pull) { g.x += (cx - g.x) * Math.min(1, dt * 10); g.z += (cz - g.z) * Math.min(1, dt * 10); }
    if (d < 0.4) { gems.splice(i, 1); P.xp += g.v; gotDung += g.v; C.SFX.pick(Math.min(12, P.xp % 12)); if (P.xp >= P.need) { P.xp -= P.need; P.need = Math.round(P.need * 1.22 + 3); levelUp(); } continue; }
  }
  for (const g of gems) { if (gi >= 600) break; tmp.position.set(g.x, 0.15 + Math.sin(time * 4 + g.x) * 0.04, g.z); tmp.rotation.set(time, time * 1.3, 0); tmp.scale.setScalar(g.v > 1 ? 1.5 : 1); tmp.updateMatrix(); gemIm.setMatrixAt(gi, tmp.matrix); gemIm.setColorAt(gi, col.set(g.v >= 3 ? 0xffe070 : g.v > 1 ? 0xffb050 : 0xd89a50)); gi++; }
  gemIm.count = gi; gemIm.instanceMatrix.needsUpdate = true; gemIm.instanceColor.needsUpdate = true;
  if (time >= END && !done && !toads.some(t => t.boss)) win();
  // 그리기
  const moving = !!(mx || mz);
  player.position.set(P.x, 0, P.z); if (pMixer) { pWalk.weight += ((moving ? 1 : 0) - pWalk.weight) * Math.min(1, dt * 10); pIdle.weight = 1 - pWalk.weight; pWalk.timeScale = P.speed / 4.2 * 1.4; pMixer.update(dt); }
  player.rotation.y += ((Math.atan2(P.face[0], P.face[1]) - player.rotation.y + Math.PI * 3) % (Math.PI * 2) - Math.PI) * Math.min(1, dt * 12);
  player.visible = P.inv <= 0 || Math.floor(time * 20) % 2 === 0; shadowP.position.set(P.x, 0.035, P.z);
  for (const al of allies) {
    al.a += dt * 0.5; let tx = P.x + Math.sin(al.a) * 3, tz = P.z + Math.cos(al.a) * 3; { let bd = 7; for (const g of gems) { const e = Math.hypot(g.x - al.x, g.z - al.z); if (e < bd && Math.hypot(g.x - P.x, g.z - P.z) < 9) { bd = e; tx = g.x; tz = g.z; } } } const dx = tx - al.x, dz = tz - al.z, d = Math.hypot(dx, dz);
    if (d > 0.2) { const sp = Math.min(P.speed * 1.1, d * 3); al.x += dx / d * sp * dt; al.z += dz / d * sp * dt; al.face = Math.atan2(dx, dz); }
    al.g.position.set(al.x, 0, al.z); al.g.rotation.y = al.face; al.mx.update(dt * (d > 0.2 ? 1.4 : 0.3));
    if ((al.t -= dt) <= 0) { al.t = 1.3; const tg = nearest(al.x, al.z, 8); if (tg) { const m = pMesh(new THREE.SphereGeometry(0.13, 8, 6), 0xffd0a0, 0x401800); m.material.color.setHex(COLORS[allies.indexOf(al)]); proj.push({ type: 'missile', m, x: al.x, z: al.z, y: 0.6, tg, spd: 9, dmg: (6 + time / 20) * P.dmg, life: 2.5, a: 0 }); } }
    const v = new THREE.Vector3(al.x, 1.3, al.z).project(camera); al.tag.style.left = (v.x + 1) / 2 * innerWidth + 'px'; al.tag.style.top = (1 - v.y) / 2 * innerHeight + 'px';
  }
  const cv = CAMS[camMode]; C.camFollow(dt, new THREE.Vector3(P.x, 0, P.z), { back: cv.back, up: cv.up, ahead: cv.ahead, lookUp: cv.lookUp, yaw: camYaw, k: 6 });
  const mm = Math.floor(Math.max(0, END - time) / 60), ss = Math.floor(Math.max(0, END - time) % 60);
  $('htime').textContent = `${mm}:${String(ss).padStart(2, '0')}`; $('hlv').textContent = P.lvl; $('hkill').textContent = kills;
  $('hhp').style.width = Math.max(0, P.hp / P.maxHp * 100) + '%'; $('hhpt').textContent = `${Math.max(0, Math.ceil(P.hp))} / ${P.maxHp}`; $('hxp').style.width = P.xp / P.need * 100 + '%';
  $('hdash').style.setProperty('--k', Math.max(0, rollCD / (2.2 * P.cd)));
  const wk = Object.values(W).filter(w => w.lv).map(w => w.name + w.lv).join(); if (wk !== hudW) { hudW = wk; $('hweap').innerHTML = Object.values(W).filter(w => w.lv).map(w => `<div class="wi" style="--c:#${w.color.toString(16).padStart(6, '0')}"><div class="ball"></div><span>${w.name}</span><b>${w.lv}</b></div>`).join(''); }
  C.partsTick(dt);
});

// 녹화용 자동 조종: 적이 적은 쪽으로 돌면서 조각을 줍는다
function autoMove() {
  let ax = 0, az = 0; for (const f of foes) { const dx = P.x - f.x, dz = P.z - f.z, d = Math.hypot(dx, dz); if (d < 5) { ax += dx / d / (d * d); az += dz / d / (d * d); } }
  for (const t of toads) { const dx = P.x - t.x, dz = P.z - t.z, d = Math.hypot(dx, dz); if (d < 9) { ax += dx / d * 0.3; az += dz / d * 0.3; } }
  const g = gems.reduce((b, g) => { const d = Math.hypot(g.x - P.x, g.z - P.z); return d < b.d ? { g, d } : b; }, { d: 9 }).g;
  if (g) { const dx = g.x - P.x, dz = g.z - P.z, d = Math.hypot(dx, dz) || 1; ax += dx / d * 0.25; az += dz / d * 0.25; }
  ax += Math.sin(time * 0.4) * 0.05; az += Math.cos(time * 0.4) * 0.05; ax -= P.x * 0.003; az -= P.z * 0.003;
  const l = Math.hypot(ax, az) || 1; return [ax / l, az / l];
}
function autoPick() { const i = choosing.findIndex(o => o.w && !o.up); return i >= 0 ? i : choosing.findIndex(o => o.w) >= 0 ? choosing.findIndex(o => o.w) : 0; }
window.UI = { startMatch, startGame, show }; window.G = { cam: m => { camMode = m; }, gems: () => gems.map(g => [g.x.toFixed(1), g.z.toFixed(1), g.pull]), al: () => allies.map(a => [a.x.toFixed(1), a.z.toFixed(1)]), state: () => ({ time, kills, lvl: P.lvl, hp: P.hp, foes: foes.length, weapons: Object.entries(W).filter(([, w]) => w.lv).map(([k, w]) => k + w.lv).join(','), toads: toads.length, done }), P, W, skip(t) { time = t; }, toadClips: () => toadClips.map(c => c.name) };
