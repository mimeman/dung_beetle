// 똥 투게더 프로토타입: 한 화면 로컬 멀티(키보드 2 + 패드 4) + 봇, 섬 난투 3판 1세트.
// 재미 검증용. 수치는 전부 초안(문서 02-game-flow.md 기준).
import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';

const A = window.ASSETS || {};
const $ = id => document.getElementById(id);
const b64buf = d => { const s = atob(d.split(',')[1]); const u = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u.buffer; };
const texL = new THREE.TextureLoader();
const tex = n => { if (!A[n]) return null; const t = texL.load(A[n]); t.colorSpace = THREE.SRGBColorSpace; return t; };
const DEMO = location.hash.includes('demo'), CLOSE = location.hash.includes('close'), SIM = location.hash.includes('sim');
const LOG = window.__log = [];

// ───────── 수치 (초안) ─────────
const T = {
  R_ISLAND: 22, SEA_Y: -1.2,
  BALL_START: 0.45, BALL_MIN: 0.2, BALL_MAX: 0.85,
  SPEED: 6.2, ACCEL: 18, FRICTION: 3.2,
  DASH_V: 13, DASH_T: 0.22, DASH_CD: 1.4,
  THROW_CD: 0.55, CHUNK_COST: 0.035, CHUNK_V: 13, CHUNK_SLOW: 2, CHUNK_KNOCK: 2.5,
  PEBBLE_V: 17, PEBBLE_CHIP: 0.07, PEBBLE_KNOCK: 5, PEBBLE_MAX: 7,
  REGROW: 0.12, BIT_GAIN: 0.03,
  ROUND_T: 120, ZONE_START: 40, ZONE_END: 100, ZONE_R0: 26, ZONE_R1: 5, ZONE_SHRINK: 0.06,
  PTS: [3, 2, 1],
};

// 오늘의 똥 6종 (문서의 12종 중 프로토타입용)
const DUNG = {
  cow: { name: '소똥', tier: 'common', desc: '던진 똥이 미끄러운 웅덩이가 됨', col: 0x6b4a2b },
  rabbit: { name: '토끼똥', tier: 'common', desc: '작은 똥 3발 부채꼴', col: 0x4a3524 },
  horse: { name: '말똥', tier: 'common', desc: '돌진 길이 1.5배', col: 0x8a6a3a },
  goat: { name: '염소똥', tier: 'common', desc: '던진 똥이 한 번 튕김', col: 0x3a2a1a },
  elephant: { name: '코끼리똥', tier: 'rare', desc: '무겁다. 덜 밀림, 조금 느림', col: 0x7a6a50 },
  gold: { name: '황금똥', tier: 'leg', desc: '이번 판 점수 2배', col: 0xe8b830 },
};
const DUNG_KEYS = Object.keys(DUNG);
const rollDung = () => { const r = Math.random(); if (r < 0.06) return 'gold'; if (r < 0.2) return 'elephant'; return ['cow', 'rabbit', 'horse', 'goat'][Math.floor(Math.random() * 4)]; };

const COLORS = [0xd9894a, 0x5aa0e0, 0xe06a8a, 0x7ac060, 0xa07ad8, 0xe0c040];
const BOTNAMES = ['굴리기장인', '경단러버', '냄새대장', '말똥구리99', '데굴데굴', '풍뎅이형', '똥손아님', '쇠똥이'];
const LINES = ['갖고 빨쥬?', '아무것도 못하쥬?', '응 내똥이 최고야'];

// ───────── 렌더 ─────────
const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setPixelRatio(Math.min(devicePixelRatio, 2)); renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
document.body.appendChild(renderer.domElement);
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x9fd6f0); scene.fog = new THREE.Fog(0x9fd6f0, 45, 110);
const camera = new THREE.PerspectiveCamera(45, innerWidth / innerHeight, 0.1, 400);
addEventListener('resize', () => { renderer.setSize(innerWidth, innerHeight); camera.aspect = innerWidth / innerHeight; camera.updateProjectionMatrix(); });
scene.add(new THREE.HemisphereLight(0xfff4e0, 0x5a7a50, 1.6));
const sunL = new THREE.DirectionalLight(0xfff0d8, 2.2); sunL.position.set(-12, 30, 18); scene.add(sunL);

// ───────── 섬 ─────────
let hills = [];
function H(x, z) {
  const r = Math.hypot(x, z); let h = 0;
  for (const [hx, hz, hr, hh] of hills) { const d = Math.hypot(x - hx, z - hz) / hr; if (d < 1) h += hh * (1 + Math.cos(d * Math.PI)) / 2; }
  h += Math.sin(x * 0.23) * Math.cos(z * 0.19) * 0.15;
  const e = T.R_ISLAND - 3; if (r > e) h -= ((r - e) / 3) ** 2 * 2.2;
  return h;
}
const grad = (x, z) => { const e = 0.15; return [(H(x + e, z) - H(x - e, z)) / (2 * e), (H(x, z + e) - H(x, z - e)) / (2 * e)]; };
let terrain = null;
function buildTerrain() {
  if (terrain) { scene.remove(terrain); terrain.geometry.dispose(); }
  const S = T.R_ISLAND * 2 + 10, g = new THREE.PlaneGeometry(S, S, 90, 90); g.rotateX(-Math.PI / 2);
  const p = g.attributes.position, col = [], c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i), y = H(x, z); p.setY(i, y);
    if (y < -0.25) c.setRGB(0.95, 0.86, 0.62); else { const k = Math.min(1, y / 1.6); c.setRGB(0.42 + k * 0.12, 0.7 + k * 0.08, 0.3); c.offsetHSL(0, 0, Math.sin(x * 1.3 + z * 0.7) * 0.02); }
    col.push(c.r, c.g, c.b);
  }
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
  terrain = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true })); scene.add(terrain);
}
const seaMat = new THREE.MeshLambertMaterial({ color: 0x4ab4dc, transparent: true, opacity: 0.88 });
const sea = new THREE.Mesh(new THREE.CircleGeometry(200, 48), seaMat); sea.rotation.x = -Math.PI / 2; sea.position.y = T.SEA_Y; scene.add(sea);
// 물결 고리
const foam = new THREE.Mesh(new THREE.RingGeometry(T.R_ISLAND - 0.3, T.R_ISLAND + 0.6, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.5 }));
foam.rotation.x = -Math.PI / 2; foam.position.y = T.SEA_Y + 0.02; scene.add(foam);

// SNB 소품
const vegMat = new THREE.MeshLambertMaterial({ map: tex('T_SNB_Vegetation_BaseColor.png'), alphaTest: 0.5, side: THREE.DoubleSide });
const barkMat = new THREE.MeshLambertMaterial({ map: tex('T_SNB_Trees_BaseColor.jpg') });
const rockMat = new THREE.MeshLambertMaterial({ map: tex('T_SNB_Rocks_BaseColor.jpg') });
const PROPS = {};
function loadProp(n, h) {
  if (!A[n]) return null; const o = new FBXLoader().parse(b64buf(A[n]), '');
  o.traverse(c => { if (c.isMesh) { const m = [].concat(c.material).map(m => /Veg|Flower|Grass/.test(m.name) ? vegMat : /Tree|Bark|Trunk/.test(m.name) ? barkMat : rockMat); c.material = m.length === 1 ? m[0] : m; } });
  const b = new THREE.Box3().setFromObject(o), s = b.getSize(new THREE.Vector3()); o.scale.multiplyScalar(h / s.y);
  const b2 = new THREE.Box3().setFromObject(o), c = b2.getCenter(new THREE.Vector3());
  const w = new THREE.Group(); o.position.set(-c.x, -b2.min.y, -c.z); w.add(o); w.userData.rad = Math.max(b2.max.x - b2.min.x, b2.max.z - b2.min.z) * 0.4; return w;
}
for (const [n, h] of [['Tree_01_a_LOD0.fbx', 9], ['Tree_04_a_LOD0.fbx', 6], ['Rock_01_LOD0.fbx', 1.3], ['Rock_12_LOD0.fbx', 2.2], ['Rock_06_LOD0.fbx', 1.6], ['Bush_01_a.fbx', 1.1], ['Bush_02_a.fbx', 1.2], ['GrassFlower_01_LOD0.fbx', 0.5]]) { try { PROPS[n] = loadProp(n, h); } catch (e) { console.warn(n, e); } }

const world = new THREE.Group(); scene.add(world);
let solids = [], piles = [], pebbles = [], bits = [], slicks = [];
const pileMat = new THREE.MeshStandardMaterial({ color: 0x6b4a2b, roughness: 0.55 });
function addProp(n, x, z, s, solid) { const P = PROPS[n]; if (!P) return; const o = P.clone(); o.scale.setScalar(s); o.position.set(x, H(x, z) - 0.1, z); o.rotation.y = Math.random() * 6.28; world.add(o); if (solid) solids.push({ x, z, r: P.userData.rad * s }); }
function buildMap() {
  world.clear(); solids = []; piles = []; pebbles.forEach(p => scene.remove(p.m)); pebbles = []; bits.forEach(b => scene.remove(b.m)); bits = []; slicks.forEach(s => scene.remove(s.m)); slicks = [];
  hills = []; for (let i = 0; i < 5; i++) { const a = Math.random() * 6.28, d = 4 + Math.random() * 10; hills.push([Math.sin(a) * d, Math.cos(a) * d, 5 + Math.random() * 5, 0.5 + Math.random() * 1.1]); }
  buildTerrain();
  // 바깥 링: 나무·덤불 (경계 표시, 밟히지 않음)
  for (let i = 0; i < 14; i++) { const a = i / 14 * 6.28 + Math.random() * 0.2, d = T.R_ISLAND - 0.5 + Math.random(); addProp(i % 3 ? 'Bush_01_a.fbx' : 'Bush_02_a.fbx', Math.sin(a) * d, Math.cos(a) * d, 0.8 + Math.random() * 0.5, false); }
  for (let i = 0; i < 3; i++) { const a = Math.random() * 6.28, d = 28 + Math.random() * 6; addProp(i % 2 ? 'Tree_01_a_LOD0.fbx' : 'Tree_04_a_LOD0.fbx', Math.sin(a) * d, Math.cos(a) * d, 1, false); }
  // 안쪽 장애물: 바위 3~4개, 나무 1~2그루
  const free = (x, z, m) => solids.every(s => Math.hypot(s.x - x, s.z - z) > s.r + m) && Math.hypot(x, z) < T.R_ISLAND - 5;
  let k = 0; while (k < 5) { const a = Math.random() * 6.28, d = 5 + Math.random() * 12, x = Math.sin(a) * d, z = Math.cos(a) * d; if (!free(x, z, 3.5)) continue; addProp(k < 4 ? ['Rock_12_LOD0.fbx', 'Rock_06_LOD0.fbx', 'Rock_01_LOD0.fbx', 'Rock_12_LOD0.fbx'][k] : 'Tree_04_a_LOD0.fbx', x, z, k < 4 ? 1 : 0.7, true); k++; }
  // 똥 무더기 3곳 (여기 서 있으면 경단이 다시 자람)
  for (let i = 0; i < 3; i++) { for (let t = 0; t < 40; t++) { const a = i / 3 * 6.28 + Math.random() * 1.5, d = 7 + Math.random() * 8, x = Math.sin(a) * d, z = Math.cos(a) * d; if (!free(x, z, 2)) continue; const g = new THREE.Group(); for (let j = 0; j < 7; j++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.35 + Math.random() * 0.3, 10, 8), pileMat); m.position.set((Math.random() - 0.5) * 1.6, 0.05 + Math.random() * 0.15, (Math.random() - 0.5) * 1.6); m.scale.y = 0.6; g.add(m); } const ring = new THREE.Mesh(new THREE.RingGeometry(1.5, 1.7, 32), new THREE.MeshBasicMaterial({ color: 0xffe27a, transparent: true, opacity: 0.7 })); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.06; g.add(ring); g.position.set(x, H(x, z), z); world.add(g); piles.push({ x, z, r: 1.6, ring }); break; } }
  for (let i = 0; i < 5; i++) spawnPebble();
}
const pebGeo = new THREE.DodecahedronGeometry(0.16), pebMat = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, roughness: 0.8 });
function spawnPebble() {
  for (let t = 0; t < 30; t++) { const a = Math.random() * 6.28, d = Math.random() * Math.min(zoneR - 1, T.R_ISLAND - 4), x = Math.sin(a) * d, z = Math.cos(a) * d; if (solids.some(s => Math.hypot(s.x - x, s.z - z) < s.r + 0.5)) continue; const m = new THREE.Mesh(pebGeo, pebMat); m.position.set(x, H(x, z) + 0.12, z); scene.add(m); pebbles.push({ x, z, m }); return; }
}

// ───────── 얼굴 데칼 ─────────
const EXPR = ['neutral', 'taunt', 'smug', 'shocked', 'angry', 'knocked_out'];
const FACE = {}; EXPR.forEach((e, i) => { FACE[e] = {}; for (const p of ['mouth', 'brows', 'lids']) FACE[e][p] = tex(`${i + 1}_${e}_${p}.png`); });
// 머리 구면에 붙는 곡면 판
function capGeo(w, h, R) { const g = new THREE.PlaneGeometry(w, h, 12, 12), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i); p.setZ(i, Math.sqrt(Math.max(0.0001, R * R - x * x - y * y))); } g.computeVertexNormals(); return g; }

// ───────── 쇠똥구리 (기본 도형으로 새 디자인 비율 맞춤: 키 1.0) ─────────
const dungTex = tex('DungBall_basecolor.JPEG');
function makeBeetle(color) {
  const tint = new THREE.Color(color), base = new THREE.Color(0x8a5a32).lerp(tint, 0.45);
  const shellM = new THREE.MeshPhysicalMaterial({ color: base.clone().multiplyScalar(0.45), roughness: 0.25, clearcoat: 1, clearcoatRoughness: 0.15 });
  const headM = new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(0.72), roughness: 0.5 });
  const bodyM = new THREE.MeshStandardMaterial({ color: base.clone().multiplyScalar(1.05), roughness: 0.85 });
  const white = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 }), black = new THREE.MeshBasicMaterial({ color: 0x1a120c });
  const root = new THREE.Group(), body = new THREE.Group(); root.add(body); scene.add(root);
  const S = (r, m, sx, sy, sz, x, y, z, par = body) => { const o = new THREE.Mesh(new THREE.SphereGeometry(r, 20, 14), m); o.scale.set(sx, sy, sz); o.position.set(x, y, z); par.add(o); return o; };
  const belly = S(0.3, bodyM, 1, 1.15, 0.95, 0, 0.42, 0);
  for (let i = 0; i < 3; i++) { const band = new THREE.Mesh(new THREE.TorusGeometry(0.255 - i * 0.02, 0.012, 6, 24, Math.PI), bodyM); band.rotation.set(0, 0, Math.PI); band.position.set(0, 0.32 + i * 0.1, 0.17); band.scale.set(1, 0.5, 1); band.rotation.x = -0.3; body.add(band); }
  const back = S(0.32, shellM, 1.08, 1.12, 0.8, 0, 0.46, -0.07);
  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.29, 0.008, 4, 24, Math.PI), black); seam.rotation.set(0, Math.PI / 2, Math.PI / 2); seam.scale.set(1.12, 0.82, 1); seam.position.set(0, 0.46, -0.07); body.add(seam); const wingL = seam, wingR = seam;
  const headG = new THREE.Group(); headG.position.set(0, 0.8, 0.06); body.add(headG);
  const HR = 0.26; S(HR, headM, 1.1, 1, 1, 0, 0, 0, headG);
  const eyes = []; for (const sx of [-1, 1]) { const e = S(0.075, white, 1, 1.1, 0.7, sx * 0.1, 0.03, HR - 0.03, headG); const pu = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 8), black); pu.position.set(0, 0, 0.06); e.add(pu); eyes.push(e); }
  // 데칼 3장: 눈꺼풀·눈썹은 눈알 앞 구면, 입은 머리 구면
  const dm = () => new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
  const lids = new THREE.Mesh(capGeo(0.4, 0.4, HR + 0.05), dm()); lids.position.y = 0.03; headG.add(lids);
  const brows = new THREE.Mesh(capGeo(0.42, 0.42, HR + 0.04), dm()); brows.position.y = 0.11; headG.add(brows);
  const mouth = new THREE.Mesh(capGeo(0.24, 0.24, HR + 0.012), dm()); mouth.position.y = -0.1; headG.add(mouth);
  // 더듬이 3마디 (스프링)
  const ants = []; for (const sx of [-1, 1]) { let par = new THREE.Group(); par.position.set(sx * 0.09, 0.2, 0.08); par.rotation.set(-0.4, 0, sx * -0.35); headG.add(par); const segs = []; for (let i = 0; i < 3; i++) { const s = new THREE.Group(); s.position.y = i ? 0.1 : 0; par.add(s); const c = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, 0.1, 6), headM); c.position.y = 0.05; s.add(c); segs.push(s); par = s; } const tip = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), shellM); tip.position.y = 0.11; par.add(tip); ants.push({ segs, sx, a: 0, v: 0 }); }
  // 팔·다리
  const limb = (len, w) => { const g = new THREE.Group(), m = new THREE.Mesh(new THREE.CapsuleGeometry(w, len, 4, 8), bodyM); m.position.y = -len / 2; g.add(m); return g; };
  const arms = [-1, 1].map(sx => { const a = limb(0.26, 0.045); a.position.set(sx * 0.27, 0.55, 0.05); body.add(a); return a; });
  const legs = [-1, 1].map(sx => { const l = limb(0.2, 0.055); l.position.set(sx * 0.13, 0.24, 0); root.add(l); return l; });
  const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 24, 18), new THREE.MeshStandardMaterial({ map: dungTex, color: 0xffe0c0, roughness: 0.9 })); scene.add(ball);
  const crown = new THREE.Group(); { const cm = new THREE.MeshStandardMaterial({ color: 0xffcf3a, metalness: 0.6, roughness: 0.3, emissive: 0x402800 }); const band = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 12, 1, true), cm); crown.add(band); for (let i = 0; i < 5; i++) { const sp = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.1, 4), cm); const a = i / 5 * 6.28; sp.position.set(Math.sin(a) * 0.13, 0.08, Math.cos(a) * 0.13); crown.add(sp); } crown.position.set(0, 0.27, -0.02); crown.rotation.x = -0.15; headG.add(crown); crown.visible = false; }
  const shadow = new THREE.Mesh(new THREE.CircleGeometry(1, 20), new THREE.MeshBasicMaterial({ color: 0, transparent: true, opacity: 0.25, depthWrite: false })); shadow.rotation.x = -Math.PI / 2; scene.add(shadow);
  return { root, body, headG, eyes, lids, brows, mouth, ants, arms, legs, ball, crown, shadow, belly, back, wingL, wingR, mats: [shellM, headM, bodyM] };
}
function setExpr(M, e) { if (M.expr === e) return; M.expr = e; const f = FACE[e]; M.lids.material.map = f.lids; M.brows.material.map = f.brows; M.mouth.material.map = f.mouth; for (const k of ['lids', 'brows', 'mouth']) { M[k].material.needsUpdate = true; M[k].visible = !!f[k]; } }

// ───────── 소리 ─────────
let ac = null; const unlock = () => { if (!ac) try { ac = new AudioContext(); } catch { } };
addEventListener('keydown', unlock); addEventListener('pointerdown', unlock);
function snd(f, dur, type = 'sine', vol = 0.12, f2 = f) { if (!ac) return; const o = ac.createOscillator(), g = ac.createGain(), t = ac.currentTime; o.type = type; o.frequency.setValueAtTime(f, t); o.frequency.exponentialRampToValueAtTime(Math.max(20, f2), t + dur); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur); o.connect(g).connect(ac.destination); o.start(t); o.stop(t + dur); }
function noise(dur, vol = 0.2, freq = 800) { if (!ac) return; const n = ac.createBuffer(1, Math.max(1, ac.sampleRate * dur), ac.sampleRate), d = n.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); const s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = n; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol; s.connect(f).connect(g).connect(ac.destination); s.start(); }
const SFX = {
  bump: k => { snd(160 + Math.random() * 40, 0.12, 'triangle', 0.1 + k * 0.15, 70); noise(0.08, 0.1 + k * 0.1, 600); },
  dash: () => noise(0.18, 0.15, 2200),
  throw: () => snd(500, 0.12, 'sine', 0.08, 900),
  splat: () => { noise(0.15, 0.3, 900); snd(200, 0.1, 'square', 0.05, 90); },
  clink: () => { snd(1400, 0.06, 'square', 0.06, 900); noise(0.05, 0.15, 3000); },
  pick: () => snd(700, 0.07, 'sine', 0.1, 1200),
  fall: () => { snd(700, 0.6, 'sawtooth', 0.07, 90); setTimeout(() => noise(0.4, 0.3, 500), 450); },
  taunt: () => { snd(500, 0.08, 'square', 0.06, 700); setTimeout(() => snd(400, 0.12, 'square', 0.06, 300), 90); },
  tick: () => snd(880, 0.06, 'square', 0.06),
  win: () => [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => snd(f, 0.25, 'triangle', 0.12), i * 100)),
  roll: () => snd(300 + Math.random() * 600, 0.05, 'square', 0.04),
};

// ───────── 입력 ─────────
const keys = {}, pressed = {};
addEventListener('keydown', e => { if (!keys[e.code]) pressed[e.code] = true; keys[e.code] = true; if (e.code.startsWith('Arrow') || e.code === 'Space' || e.code === 'Slash') e.preventDefault(); });
addEventListener('keyup', e => keys[e.code] = false);
const KB = {
  kb1: { up: ['KeyW'], down: ['KeyS'], left: ['KeyA'], right: ['KeyD'], dash: ['KeyF'], throw: ['KeyG'], taunt: ['KeyH'] },
  kb2: { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], dash: ['Comma', 'Numpad1'], throw: ['Period', 'Numpad2'], taunt: ['Slash', 'Numpad3'] },
};
const padPrev = {}; let padNow = {};
function pollPads() { padNow = {}; for (const gp of (navigator.getGamepads ? navigator.getGamepads() : [])) { if (!gp) continue; const b = i => !!(gp.buttons[i] && gp.buttons[i].pressed); const cur = { x: gp.axes[0] || 0, y: gp.axes[1] || 0, dash: b(0), throw: b(2) || b(1), taunt: b(3), start: b(9), l: b(14), r: b(15), u: b(12), d: b(13) }; const pv = padPrev[gp.index] || {}; cur.p = {}; for (const k of ['dash', 'throw', 'taunt', 'start']) cur.p[k] = cur[k] && !pv[k]; padNow[gp.index] = cur; padPrev[gp.index] = { dash: cur.dash, throw: cur.throw, taunt: cur.taunt, start: cur.start }; } }
function readCtrl(c) {
  if (c.type === 'pad') { const g = padNow[c.pad]; if (!g) return { mx: 0, mz: 0 }; let mx = g.x, mz = g.y; if (g.l) mx = -1; if (g.r) mx = 1; if (g.u) mz = -1; if (g.d) mz = 1; const l = Math.hypot(mx, mz); if (l < 0.2) mx = mz = 0; else if (l > 1) { mx /= l; mz /= l; } return { mx, mz, dash: g.p.dash, throw: g.p.throw, taunt: g.p.taunt }; }
  const k = KB[c.type], any = a => a.some(c => keys[c]), anyP = a => a.some(c => pressed[c]);
  let mx = (any(k.right) ? 1 : 0) - (any(k.left) ? 1 : 0), mz = (any(k.down) ? 1 : 0) - (any(k.up) ? 1 : 0); const l = Math.hypot(mx, mz); if (l) { mx /= l; mz /= l; }
  return { mx, mz, dash: anyP(k.dash), throw: anyP(k.throw), taunt: anyP(k.taunt) };
}

// ───────── 파티클 ─────────
const parts = [], partGeo = new THREE.IcosahedronGeometry(1, 0);
function burst(x, y, z, n, color, spd = 3, size = 0.08) { for (let i = 0; i < n; i++) { const m = new THREE.Mesh(partGeo, new THREE.MeshBasicMaterial({ color })); m.scale.setScalar(size * (0.6 + Math.random() * 0.8)); m.position.set(x, y, z); m.userData = { v: [(Math.random() - 0.5) * spd, 1 + Math.random() * spd, (Math.random() - 0.5) * spd], t: 0.7 }; scene.add(m); parts.push(m); } }
function partsTick(dt) { for (let i = parts.length - 1; i >= 0; i--) { const p = parts[i], u = p.userData; u.v[1] -= 10 * dt; p.position.x += u.v[0] * dt; p.position.y += u.v[1] * dt; p.position.z += u.v[2] * dt; if ((u.t -= dt) < 0) { scene.remove(p); p.material.dispose(); parts.splice(i, 1); } } }

// ───────── 참가자 ─────────
let joined = []; // {type, pad}
const P = [];
function makePlayer(i, ctrl, name) {
  const M = makeBeetle(COLORS[i]); setExpr(M, 'neutral');
  const tag = document.createElement('div'); tag.className = 'tag'; tag.textContent = name; tag.style.color = '#' + COLORS[i].toString(16).padStart(6, '0'); document.body.appendChild(tag);
  const bub = document.createElement('div'); bub.className = 'bub'; bub.style.display = 'none'; document.body.appendChild(bub);
  return { i, ctrl, name, bot: ctrl.type === 'bot', human: ctrl.type !== 'bot', M, tag, bub, points: 0, x: 0, z: 0, y: 0, vx: 0, vz: 0, vy: 0, yaw: 0, r: T.BALL_START, alive: true, falling: false, slowT: 0, dashT: 0, dashCD: 0, throwCD: 0, pebble: false, dung: 'cow', exprT: 0, bubT: 0, hitBy: null, outAt: 0, phase: 0, think: 0, goal: null, roundPts: 0, hits: 0, falls: 0 };
}
const mass = p => (0.35 + (p.r / 0.45) ** 3 * 0.65) * (p.dung === 'elephant' ? 1.6 : 1);
function say(p, text, sec = 1.6) { p.bub.textContent = text; p.bub.style.display = ''; p.bubT = sec; }
function face(p, e, sec = 1) { if (p.falling || !p.alive) e = 'knocked_out'; setExpr(p.M, e); p.exprT = sec; }
function feed(html) { const d = document.createElement('div'); d.innerHTML = html; $('feed').prepend(d); setTimeout(() => d.remove(), 3500); while ($('feed').children.length > 5) $('feed').lastChild.remove(); }
const nameH = p => `<span style="color:#${COLORS[p.i].toString(16).padStart(6, '0')}">${p.name}</span>`;

// ───────── 던지는 것 ─────────
const shots = [];
const chunkGeo = new THREE.SphereGeometry(1, 10, 8), chunkMat = new THREE.MeshStandardMaterial({ map: dungTex, color: 0xa07040, roughness: 0.9 });
function throwFrom(p) {
  if (p.throwCD > 0) return;
  const dx = Math.sin(p.yaw), dz = Math.cos(p.yaw);
  if (p.pebble) {
    p.pebble = false; const m = new THREE.Mesh(pebGeo, pebMat); scene.add(m);
    shots.push({ kind: 'pebble', owner: p, m, x: p.x + dx * (p.r + 0.3), y: p.y + p.r + 0.4, z: p.z + dz * (p.r + 0.3), vx: dx * T.PEBBLE_V, vy: 3, vz: dz * T.PEBBLE_V, r: 0.16, bounce: 0 });
  } else {
    if (p.r - T.CHUNK_COST < T.BALL_MIN + 0.02) { say(p, '똥이 모자라!', 0.8); return; }
    p.r -= T.CHUNK_COST;
    const n = p.dung === 'rabbit' ? 3 : 1;
    for (let k = 0; k < n; k++) { const a = p.yaw + (k - (n - 1) / 2) * 0.28, sx = Math.sin(a), sz = Math.cos(a), cr = n > 1 ? 0.12 : 0.17; const m = new THREE.Mesh(chunkGeo, chunkMat); m.scale.setScalar(cr); scene.add(m); shots.push({ kind: 'chunk', owner: p, m, x: p.x + sx * (p.r + 0.3), y: p.y + p.r + 0.5, z: p.z + sz * (p.r + 0.3), vx: sx * T.CHUNK_V, vy: 4.5, vz: sz * T.CHUNK_V, r: cr, bounce: p.dung === 'goat' ? 1 : 0, small: n > 1 }); }
  }
  p.throwCD = T.THROW_CD; SFX.throw();
}
function shotsTick(dt) {
  for (let i = shots.length - 1; i >= 0; i--) {
    const s = shots[i]; s.vy -= 14 * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; s.m.position.set(s.x, s.y, s.z); s.m.rotation.x += dt * 10;
    let done = false;
    for (const q of P) {
      if (q === s.owner || !q.alive || q.falling) continue;
      if (Math.hypot(q.x - s.x, q.y + q.r - s.y, q.z - s.z) < q.r + s.r + 0.15) {
        const sp = Math.hypot(s.vx, s.vz) || 1, nx = s.vx / sp, nz = s.vz / sp, m = mass(q);
        if (s.kind === 'pebble') { q.r = Math.max(T.BALL_MIN, q.r - T.PEBBLE_CHIP); q.vx += nx * T.PEBBLE_KNOCK / m; q.vz += nz * T.PEBBLE_KNOCK / m; burst(s.x, s.y, s.z, 10, 0x7a5434, 4); SFX.clink(); face(q, 'shocked', 0.9); }
        else { q.slowT = T.CHUNK_SLOW * (s.small ? 0.6 : 1); q.vx += nx * T.CHUNK_KNOCK / m * (s.small ? 0.6 : 1); q.vz += nz * T.CHUNK_KNOCK / m * (s.small ? 0.6 : 1); burst(s.x, s.y, s.z, 12, 0x6b4a2b, 3); SFX.splat(); face(q, 'angry', T.CHUNK_SLOW); if (s.owner.dung === 'cow') addSlick(q.x, q.z); }
        q.hitBy = s.owner; q.hitT = 3; s.owner.hits++;
        face(s.owner, 'smug', 1.2); if (s.owner.bot && Math.random() < 0.35) taunt(s.owner);
        done = true; break;
      }
    }
    if (!done && s.y < H(s.x, s.z) + s.r * 0.5) {
      if (s.bounce > 0) { s.bounce--; s.vy = Math.abs(s.vy) * 0.75; s.y = H(s.x, s.z) + s.r * 0.6; continue; }
      done = true;
      if (s.kind === 'chunk') { if (s.owner.dung === 'cow') addSlick(s.x, s.z); else if (Math.hypot(s.x, s.z) < T.R_ISLAND - 2) { s.m.position.y = H(s.x, s.z) + 0.05; s.m.scale.y *= 0.5; bits.push({ x: s.x, z: s.z, m: s.m, t: 12 }); shots.splice(i, 1); continue; } burst(s.x, H(s.x, s.z), s.z, 5, 0x6b4a2b, 2); }
      else if (Math.hypot(s.x, s.z) < T.R_ISLAND - 3 && pebbles.length < T.PEBBLE_MAX) { s.m.position.y = H(s.x, s.z) + 0.12; pebbles.push({ x: s.x, z: s.z, m: s.m }); shots.splice(i, 1); continue; }
    }
    if (done || s.y < T.SEA_Y - 2) { scene.remove(s.m); shots.splice(i, 1); }
  }
  for (let i = bits.length - 1; i >= 0; i--) { if ((bits[i].t -= dt) < 0) { scene.remove(bits[i].m); bits.splice(i, 1); } }
  for (let i = slicks.length - 1; i >= 0; i--) { const s = slicks[i]; s.t -= dt; s.m.material.opacity = Math.min(0.55, s.t * 0.3); if (s.t < 0) { scene.remove(s.m); slicks.splice(i, 1); } }
}
function addSlick(x, z) { const m = new THREE.Mesh(new THREE.CircleGeometry(1.5, 24), new THREE.MeshBasicMaterial({ color: 0x8a6a30, transparent: true, opacity: 0.55, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(x, H(x, z) + 0.04, z); scene.add(m); slicks.push({ x, z, r: 1.5, t: 6, m }); }
function taunt(p) { if (p.bubT > 0.3) return; say(p, LINES[Math.floor(Math.random() * LINES.length)]); face(p, 'taunt', 1.5); SFX.taunt(); }

// ───────── 봇 ─────────
function botThink(p, dt) {
  const alive = P.filter(q => q !== p && q.alive && !q.falling);
  p.think -= dt; let mx = 0, mz = 0, dash = false, thr = false, tau = false;
  const dC = Math.hypot(p.x, p.z), safeR = Math.min(T.R_ISLAND - 4.5, zoneR - 1.5);
  if (p.think <= 0) {
    p.think = 0.3 + Math.random() * 0.4;
    const peb = !p.pebble && pebbles.slice().sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    const pile = p.r < 0.34 && piles.filter(q => Math.hypot(q.x, q.z) < zoneR).sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z))[0];
    const tgt = alive.sort((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(a.x, a.z) * 0.6) - (Math.hypot(b.x - p.x, b.z - p.z) - Math.hypot(b.x, b.z) * 0.6))[0];
    if (pile) p.goal = { x: pile.x, z: pile.z, kind: 'pile' };
    else if (peb && Math.hypot(peb.x - p.x, peb.z - p.z) < 6) p.goal = { x: peb.x, z: peb.z, kind: 'peb' };
    else if (tgt) p.goal = { tgt, kind: 'hunt' };
  }
  const g = p.goal;
  if (g) {
    let gx = g.tgt ? g.tgt.x : g.x, gz = g.tgt ? g.tgt.z : g.z;
    if (g.kind === 'hunt') { // 상대를 바깥쪽으로 밀도록 상대의 안쪽 뒤에서 접근
      const t = g.tgt, td = Math.hypot(t.x, t.z) || 1, ox = t.x / td, oz = t.z / td, d = Math.hypot(t.x - p.x, t.z - p.z);
      if (d > 3) { gx = t.x - ox * 2; gz = t.z - oz * 2; }
      const fx = Math.sin(p.yaw), fz = Math.cos(p.yaw), al = ((t.x - p.x) * fx + (t.z - p.z) * fz) / (d || 1);
      if (d < 4.5 && al > 0.85 && p.dashCD <= 0 && Math.random() < 0.08) dash = true;
      if (d > 5 && d < 13 && al > 0.9 && p.throwCD <= 0 && (p.pebble || (p.r > 0.4 && Math.random() < 0.03))) thr = true;
    }
    const l = Math.hypot(gx - p.x, gz - p.z); if (l > 0.3) { mx = (gx - p.x) / l; mz = (gz - p.z) / l; }
    if (g.kind === 'pile' && l < 1) mx = mz = 0;
  }
  if (dC > safeR) { const k = Math.min(1.5, (dC - safeR) * 0.6); mx -= p.x / dC * k; mz -= p.z / dC * k; }
  for (const s of solids) { const d = Math.hypot(p.x - s.x, p.z - s.z); if (d < s.r + p.r + 1.2) { mx += (p.x - s.x) / d * 0.8; mz += (p.z - s.z) / d * 0.8; } }
  if (Math.random() < 0.002) tau = true;
  const l = Math.hypot(mx, mz); if (l > 1) { mx /= l; mz /= l; }
  // 봇은 손이 조금 둔함
  p.bmx = (p.bmx || 0) + (mx - (p.bmx || 0)) * Math.min(1, dt * 5); p.bmz = (p.bmz || 0) + (mz - (p.bmz || 0)) * Math.min(1, dt * 5);
  return { mx: p.bmx, mz: p.bmz, dash, throw: thr, taunt: tau };
}

// ───────── 흐름 ─────────
let mode = 'title', round = 0, t = 0, zoneR = T.ZONE_R0, msgT = 0, outOrder = [], endT = 0, resT = 0;
const zoneMat = new THREE.MeshBasicMaterial({ color: 0x9aff5a, transparent: true, opacity: 0.25, side: THREE.DoubleSide, depthWrite: false });
const zone = new THREE.Mesh(new THREE.CylinderGeometry(1, 1, 6, 64, 1, true), zoneMat); zone.position.y = 1.5; scene.add(zone);
function msg(text, sec = 1.2) { $('msg').textContent = text; $('msg').style.opacity = 1; msgT = sec; }
function show(id) { for (const k of ['title', 'roul', 'res']) $(k).classList.toggle('on', k === id); const play = id === null; $('hud').style.display = play ? 'block' : 'none'; $('cards').style.display = play ? 'flex' : 'none'; }

function renderSlots() {
  const html = []; for (let i = 0; i < 6; i++) { const j = joined[i]; const c = '#' + COLORS[i].toString(16).padStart(6, '0'); html.push(j ? `<div class="slot in" style="--c:${c}"><div class="dot"></div><b>${i + 1}P</b>${j.type === 'kb1' ? '키보드 왼쪽' : j.type === 'kb2' ? '키보드 오른쪽' : '패드 ' + (j.pad + 1)}</div>` : `<div class="slot" style="--c:${c}"><div class="dot" style="opacity:.3"></div>비었음<br><small>봇이 채움</small></div>`); }
  $('slots').innerHTML = html.join('');
}
function titleTick() {
  const tryJoin = c => { if (joined.length < 6 && !joined.some(j => j.type === c.type && j.pad === c.pad)) { joined.push(c); SFX.pick(); renderSlots(); } };
  if (pressed.KeyF) tryJoin({ type: 'kb1' });
  if (pressed.Comma || pressed.Numpad1) tryJoin({ type: 'kb2' });
  for (const k in padNow) if (padNow[k].p.dash) tryJoin({ type: 'pad', pad: +k });
  const start = pressed.Enter || Object.values(padNow).some(g => g.p.start);
  if (start || DEMO) startSet();
}
function startSet() {
  P.forEach(p => { scene.remove(p.M.root, p.M.ball, p.M.shadow); p.tag.remove(); p.bub.remove(); }); P.length = 0;
  const names = BOTNAMES.slice().sort(() => Math.random() - 0.5);
  for (let i = 0; i < 6; i++) { const j = joined[i]; P.push(makePlayer(i, j || { type: 'bot' }, j ? `${i + 1}P` : names[i])); }
  round = 0; nextRound();
}
function nextRound() {
  round++; buildMap(); outOrder = []; t = 0; zoneR = T.ZONE_R0; endT = 0;
  shots.forEach(s => scene.remove(s.m)); shots.length = 0;
  const lead = Math.max(...P.map(p => p.points));
  P.forEach((p, k) => {
    const a = k / P.length * 6.28 + 0.3, d = 11; p.x = Math.sin(a) * d; p.z = Math.cos(a) * d; p.y = H(p.x, p.z); p.vx = p.vz = p.vy = 0; p.yaw = Math.atan2(-p.x, -p.z);
    p.r = T.BALL_START; p.alive = true; p.falling = false; p.slowT = p.dashT = p.dashCD = 0; p.pebble = false; p.hitBy = null; p.roundPts = 0; p.goal = null;
    p.M.root.visible = p.M.ball.visible = p.M.shadow.visible = true; setExpr(p.M, 'neutral');
    p.M.crown.visible = round > 1 && lead > 0 && p.points === lead;
    p.dung = rollDung();
    p.M.ball.material.color.set(p.dung === 'gold' ? 0xffe070 : 0xffe0c0); p.M.ball.material.emissive = new THREE.Color(p.dung === 'gold' ? 0x403000 : 0);
  });
  // 똥 뽑기 연출
  mode = 'roulette'; show('roul'); $('rtitle').textContent = `${round}판 · 오늘의 똥 뽑기`; $('rsub').textContent = '제발 다음 판엔 좋은 똥…';
  $('rcards').innerHTML = P.map(p => `<div class="rc" id="rc${p.i}" style="--c:#${COLORS[p.i].toString(16).padStart(6, '0')}"><div class="nm">${p.name}</div><div class="dn">?</div><div class="ds"></div></div>`).join('');
  let spin = 0; const iv = setInterval(() => { spin++; P.forEach(p => { const el = $('rc' + p.i); if (!el) return; const stop = spin > 10 + p.i * 3; const k = stop ? p.dung : DUNG_KEYS[Math.floor(Math.random() * DUNG_KEYS.length)]; el.querySelector('.dn').textContent = DUNG[k].name; if (stop && !el.dataset.done) { el.dataset.done = 1; el.querySelector('.ds').textContent = DUNG[k].desc; el.classList.add(DUNG[k].tier); SFX.pick(); } }); if (spin % 2) SFX.roll(); if (spin > 10 + P.length * 3 + 8) { clearInterval(iv); startCountdown(); } }, DEMO ? 60 : 90);
}
function startCountdown() {
  show(null); mode = 'count'; let c = 3; const cd = () => { msg(c ? String(c) : '굴려!', 0.7); SFX.tick(); if (c-- > 0) setTimeout(cd, 650); else mode = 'play'; }; cd();
}
function eliminate(p, why) {
  LOG.push({ round, t: +t.toFixed(1), out: p.name, r: +p.r.toFixed(2), by: p.hitBy && p.hitT > 0 ? p.hitBy.name : null });
  p.alive = false; outOrder.push(p); p.outAt = t; p.falls++;
  const by = p.hitBy && p.hitT > 0 ? p.hitBy : null;
  feed(by ? `${nameH(by)} → ${nameH(p)} 퐁당` : `${nameH(p)} ${why}`);
  if (by && by.alive) { face(by, 'smug', 1.5); if (by.bot && Math.random() < 0.6) taunt(by); }
}
function endRound() {
  mode = 'roundEnd'; endT = 0; LOG.push({ round, end: +t.toFixed(1), left: P.filter(p => p.alive).length });
  const alive = P.filter(p => p.alive).sort((a, b) => b.r - a.r);
  const rank = [...alive, ...outOrder.slice().reverse()];
  rank.forEach((p, k) => { const pts = (T.PTS[k] || 0) * (p.dung === 'gold' ? 2 : 1); p.roundPts = pts; p.points += pts; p.rank = k + 1; });
  msg(alive.length === 1 ? `${alive[0].name} 생존!` : '시간 끝!', 2);
  SFX.win(); alive.forEach(p => { face(p, 'taunt', 3); say(p, '응 내똥이 최고야', 2.5); });
  setTimeout(() => showResult(rank), DEMO ? 1800 : 2500);
}
function showResult(rank) {
  const last = round >= 3; mode = 'result'; resT = 0; show('res');
  const lead = Math.max(...P.map(p => p.points));
  $('restitle').textContent = last ? '세트 끝! 최종 순위' : `${round}판 결과`;
  const rows = (last ? P.slice().sort((a, b) => b.points - a.points) : rank).map((p, k) => `<tr><td>${last ? (p.points === lead ? '<span class="crown">👑</span>' : k + 1) : p.rank}</td><td style="color:#${COLORS[p.i].toString(16).padStart(6, '0')};font-weight:900;text-shadow:0 0 2px #3a2615">${p.name}</td><td>${DUNG[p.dung].name}</td><td>${last ? '' : '+' + p.roundPts}</td><td><b>${p.points}</b></td><td>${p.hits}</td></tr>`).join('');
  $('restable').innerHTML = `<table><tr><th>순위</th><th>이름</th><th>이번 똥</th><th>${last ? '' : '얻은 점수'}</th><th>총점</th><th>맞힌 횟수</th></tr>${rows}</table>`;
  $('resgo').textContent = last ? 'Enter: 새 세트 · Esc: 참가 화면' : 'Enter: 다음 판';
  if (last) { SFX.win(); }
}

// ───────── 한 프레임 ─────────
function playerStep(p, dt, inp) {
  if (!p.alive) return;
  if (p.falling) { p.vy -= 18 * dt; p.y += p.vy * dt; p.x += p.vx * dt; p.z += p.vz * dt; if (p.y < T.SEA_Y - 2) { eliminate(p, '바다로 굴러감'); p.M.root.visible = p.M.ball.visible = p.M.shadow.visible = false; burst(p.x, T.SEA_Y, p.z, 20, 0xffffff, 5, 0.1); } return; }
  const slick = slicks.some(s => Math.hypot(s.x - p.x, s.z - p.z) < s.r);
  let spd = T.SPEED * (1.15 - (p.r - 0.2) * 0.45) * (p.slowT > 0 ? 0.5 : 1) * (p.dung === 'elephant' ? 0.88 : 1);
  const acc = slick ? T.ACCEL * 0.25 : T.ACCEL, fr = slick ? 0.4 : T.FRICTION;
  if (p.dashT <= 0) {
    const tvx = inp.mx * spd, tvz = inp.mz * spd;
    if (inp.mx || inp.mz) { const k = Math.min(1, acc * dt / spd); p.vx += (tvx - p.vx) * k; p.vz += (tvz - p.vz) * k; }
    else { const k = Math.exp(-fr * dt); p.vx *= k; p.vz *= k; }
  } else p.dashT -= dt;
  if (inp.mx || inp.mz) p.yaw = lerpAng(p.yaw, Math.atan2(inp.mx, inp.mz), Math.min(1, dt * 12));
  if (inp.dash && p.dashCD <= 0) { const dv = T.DASH_V * (p.dung === 'horse' ? 1.25 : 1); p.vx = Math.sin(p.yaw) * dv; p.vz = Math.cos(p.yaw) * dv; p.dashT = T.DASH_T * (p.dung === 'horse' ? 1.5 : 1); p.dashCD = T.DASH_CD; SFX.dash(); burst(p.x, p.y + 0.1, p.z, 6, 0xe8d8b0, 2, 0.1); }
  if (inp.throw) throwFrom(p);
  if (inp.taunt) taunt(p);
  // 비탈
  const [gx, gz] = grad(p.x, p.z); p.vx -= gx * 5 * dt; p.vz -= gz * 5 * dt;
  p.x += p.vx * dt; p.z += p.vz * dt;
  for (const s of solids) { const dx = p.x - s.x, dz = p.z - s.z, d = Math.hypot(dx, dz), mn = s.r + p.r; if (d < mn && d > 1e-4) { p.x = s.x + dx / d * mn; p.z = s.z + dz / d * mn; const vn = (p.vx * dx + p.vz * dz) / d; if (vn < 0) { p.vx -= 1.6 * vn * dx / d; p.vz -= 1.6 * vn * dz / d; } } }
  p.y = H(p.x, p.z);
  if (Math.hypot(p.x, p.z) > T.R_ISLAND - 0.3 || p.y < T.SEA_Y + 0.1) { p.falling = true; p.vy = 2; face(p, 'knocked_out', 9); SFX.fall(); say(p, '으아아악', 1.2); }
  // 줍기·자라기·안개
  for (let i = pebbles.length - 1; i >= 0; i--) { const b = pebbles[i]; if (!p.pebble && Math.hypot(b.x - p.x, b.z - p.z) < p.r + 0.4) { p.pebble = true; scene.remove(b.m); pebbles.splice(i, 1); SFX.pick(); } }
  for (let i = bits.length - 1; i >= 0; i--) { const b = bits[i]; if (Math.hypot(b.x - p.x, b.z - p.z) < p.r + 0.3) { p.r = Math.min(T.BALL_MAX, p.r + T.BIT_GAIN); scene.remove(b.m); bits.splice(i, 1); SFX.pick(); } }
  for (const q of piles) if (Math.hypot(q.x - p.x, q.z - p.z) < q.r) p.r = Math.min(T.BALL_MAX, p.r + T.REGROW * dt);
  if (Math.hypot(p.x, p.z) > zoneR) { p.r = Math.max(T.BALL_MIN, p.r - T.ZONE_SHRINK * dt); if (Math.random() < dt * 4) burst(p.x, p.y + p.r * 2, p.z, 1, 0x9aff5a, 1); if (p.r <= T.BALL_MIN) { face(p, 'knocked_out', 9); eliminate(p, '방귀에 기절'); burst(p.x, p.y + 0.5, p.z, 16, 0x9aff5a, 3, 0.12); SFX.fall(); p.M.root.visible = p.M.ball.visible = p.M.shadow.visible = false; return; } }
  p.slowT -= dt; p.dashCD -= dt; p.throwCD -= dt; p.hitT = (p.hitT || 0) - dt;
}
function lerpAng(a, b, k) { let d = ((b - a + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI; return a + d * k; }
function collide() {
  for (let i = 0; i < P.length; i++) for (let j = i + 1; j < P.length; j++) {
    const a = P[i], b = P[j]; if (!a.alive || !b.alive || a.falling || b.falling) continue;
    const dx = b.x - a.x, dz = b.z - a.z, d = Math.hypot(dx, dz), mn = a.r + b.r; if (d >= mn || d < 1e-4) continue;
    const nx = dx / d, nz = dz / d, ma = mass(a), mb = mass(b), ov = mn - d;
    a.x -= nx * ov * mb / (ma + mb); a.z -= nz * ov * mb / (ma + mb); b.x += nx * ov * ma / (ma + mb); b.z += nz * ov * ma / (ma + mb);
    const rv = (b.vx - a.vx) * nx + (b.vz - a.vz) * nz; if (rv > 0) continue;
    // 파티 게임 탄성: 기본 튕김 + 돌진 보너스
    const pop = 1.8 + (a.dashT > 0 || b.dashT > 0 ? 4 : 0), J = (-(1 + 0.9) * rv + pop) / (1 / ma + 1 / mb);
    a.vx -= J * nx / ma; a.vz -= J * nz / ma; b.vx += J * nx / mb; b.vz += J * nz / mb;
    a.hitBy = b; a.hitT = 3; b.hitBy = a; b.hitT = 3;
    const k = Math.min(1, J / 12); SFX.bump(k); burst((a.x + b.x) / 2, a.y + a.r, (a.z + b.z) / 2, 4 + Math.round(k * 8), 0xffe8a0, 3, 0.07);
    if (J > 6) { const loser = J / ma > J / mb ? a : b, win = loser === a ? b : a; face(loser, 'shocked', 0.8); face(win, 'smug', 0.8); cam.shake = Math.max(cam.shake, k * 0.4); }
  }
}

// 모델 자세: 걷기·밀기 (codex-brief 수치를 간략히)
const tmpV = new THREE.Vector3();
function poseTick(p, dt) {
  const M = p.M; if (!M.root.visible) return;
  const sp = Math.hypot(p.vx, p.vz), dir = p.yaw, fx = Math.sin(dir), fz = Math.cos(dir);
  const by = p.falling ? p.y : H(p.x, p.z);
  M.ball.scale.setScalar(p.r); M.ball.position.set(p.x, by + p.r, p.z);
  if (sp > 0.01) M.ball.rotateOnWorldAxis(tmpV.set(p.vz, 0, -p.vx).normalize(), sp * dt / p.r);
  const bx = p.x - fx * (p.r + 0.28), bz = p.z - fz * (p.r + 0.28);
  M.root.position.set(bx, (p.falling ? p.y : H(bx, bz)), bz);
  const want = ((p.M.expr === 'taunt' || p.M.expr === 'smug') && p.exprT > 0) ? Math.atan2(camera.position.x - bx, camera.position.z - bz) : dir; M.root.rotation.y = lerpAng(M.root.rotation.y, want, Math.min(1, dt * 14));
  const run = Math.min(1, sp / 5); p.phase += sp * dt / (0.25 + run * 0.2) * Math.PI;
  const lean = ((p.M.expr === 'taunt' || p.M.expr === 'smug') && p.exprT > 0) ? 0 : 0.12 + run * 0.2 + (p.dashT > 0 ? 0.2 : 0);
  M.body.rotation.x += (lean - M.body.rotation.x) * Math.min(1, dt * 10);
  M.body.position.y = Math.abs(Math.sin(p.phase)) * 0.04 * Math.min(1, sp);
  M.body.rotation.z = Math.sin(p.phase) * 0.08 * Math.min(1, sp / 2);
  M.legs[0].rotation.x = Math.sin(p.phase) * 0.7 * Math.min(1, sp); M.legs[1].rotation.x = -M.legs[0].rotation.x;
  // 팔: 경단 위쪽 뒤를 짚음. 경단이 커지면 팔이 더 올라감
  const armUp = -1.2 - (p.r - 0.45) * 1.2; M.arms.forEach((a, k) => { a.rotation.x = armUp + Math.sin(p.phase + k * Math.PI) * 0.15 * Math.min(1, sp); a.rotation.z = (k ? -1 : 1) * 0.15; });
  // 찌그러짐
  const sq = p.exprT > 0 && p.M.expr === 'shocked' ? Math.min(0.15, 0.15 * p.exprT) : 0; M.body.scale.set(1 + sq, 1 - sq, 1 + sq);
  // 더듬이 스프링 (약 4 Hz, 감쇠 0.4)
  const accel = (p.prevSp === undefined ? 0 : (sp - p.prevSp) / Math.max(dt, 1e-3)); p.prevSp = sp;
  for (const a of M.ants) { const w = 2 * Math.PI * 4, f = -w * w * a.a - 2 * 0.4 * w * a.v - accel * 0.6; a.v += f * dt; a.a += a.v * dt; a.a = Math.max(-0.6, Math.min(0.6, a.a)); a.segs.forEach((s, i) => s.rotation.x = a.a * [0.3, 0.6, 1][i]); }
  // 눈알 굴리기: 가까운 상대 쪽
  M.shadow.position.set(p.x, H(p.x, p.z) + 0.03, p.z); M.shadow.scale.setScalar(p.r * 1.3 + 0.3); M.shadow.visible = !p.falling;
  if (p.exprT > 0 && (p.exprT -= dt) <= 0) setExpr(M, p.slowT > 0 ? 'angry' : 'neutral');
  if (p.bubT > 0 && (p.bubT -= dt) <= 0) p.bub.style.display = 'none';
}

// 카메라: 사람 플레이어(없으면 전원)를 한 화면에 담음
const cam = { pos: new THREE.Vector3(0, 30, 28), look: new THREE.Vector3(), shake: 0 };
function camTick(dt) {
  let focus = DEMO ? P.slice(0, 2).filter(p => p.alive) : P.filter(p => p.alive && p.human); if (!focus.length || mode === 'roundEnd') focus = P.filter(p => p.alive); if (!focus.length) focus = P;
  let cx = 0, cz = 0; focus.forEach(p => { cx += p.x; cz += p.z; }); cx /= focus.length || 1; cz /= focus.length || 1;
  let spread = 0; focus.forEach(p => spread = Math.max(spread, Math.hypot(p.x - cx, (p.z - cz) * 1.4)));
  if (mode !== 'play' && mode !== 'roundEnd') { cx = cz = 0; spread = 20; }
  const dist = Math.max(12, Math.min(34, spread * 1.8 + 9));
  cam.look.lerp(tmpV.set(cx * 0.85, 0, cz * 0.85), Math.min(1, dt * 3));
  const D = CLOSE ? 4 : dist; if (CLOSE) cam.look.copy(tmpV.set(P[0].x, P[0].y + 0.5, P[0].z));
  cam.pos.lerp(tmpV.set(cam.look.x + (CLOSE ? D * 0.6 : 0), cam.look.y + D * 0.62, cam.look.z + D * 0.8), Math.min(1, CLOSE ? 1 : dt * 2.5));
  camera.position.copy(cam.pos); if (cam.shake > 0) { camera.position.x += (Math.random() - 0.5) * cam.shake; camera.position.y += (Math.random() - 0.5) * cam.shake; cam.shake = Math.max(0, cam.shake - dt); }
  camera.lookAt(cam.look);
}
function uiTick() {
  const v = new THREE.Vector3();
  for (const p of P) {
    const vis = p.alive && !p.falling && mode !== 'title' && mode !== 'result' && mode !== 'roulette';
    v.set(p.x, H(p.x, p.z) + p.r * 2 + 1.1, p.z).project(camera); const sx = (v.x + 1) / 2 * innerWidth, sy = (1 - v.y) / 2 * innerHeight;
    p.tag.style.display = vis ? '' : 'none'; p.tag.style.left = sx + 'px'; p.tag.style.top = sy + 'px';
    p.tag.textContent = (p.M.crown.visible ? '👑' : '') + p.name + (p.pebble ? ' 🪨' : '');
    if (p.bubT > 0) { p.bub.style.left = sx + 'px'; p.bub.style.top = sy - 18 + 'px'; p.bub.style.display = mode === 'result' || mode === 'roulette' ? 'none' : ''; }
  }
  if (mode === 'play' || mode === 'count' || mode === 'roundEnd') {
    const left = Math.max(0, T.ROUND_T - t); $('hud').innerHTML = `${round}/3판 · ${Math.floor(left / 60)}:${String(Math.floor(left % 60)).padStart(2, '0')}${t > T.ZONE_START - 5 && t < T.ZONE_START ? ' · 방귀 안개 온다!' : ''}`;
    $('cards').innerHTML = P.map(p => `<div class="pc${p.alive ? '' : ' out'}" style="--c:#${COLORS[p.i].toString(16).padStart(6, '0')}"><div class="n">${p.M.crown.visible ? '👑' : ''}${p.name}${p.human ? ' ★' : ''}</div>${DUNG[p.dung].name} · ${p.points}점${p.pebble ? ' · 🪨' : ''}<div class="bar"><i style="width:${(p.r - T.BALL_MIN) / (T.BALL_MAX - T.BALL_MIN) * 100}%"></i></div></div>`).join('');
  }
}

let last = performance.now();
function loop(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; pollPads();
  if (mode === 'title') titleTick();
  for (let sub = 0; sub < (SIM ? 8 : 1); sub++) if (mode === 'play' || mode === 'roundEnd') {
    if (mode === 'play') t += dt;
    zoneR = t < T.ZONE_START ? T.ZONE_R0 : Math.max(T.ZONE_R1, T.ZONE_R0 - (T.ZONE_R0 - T.ZONE_R1) * (t - T.ZONE_START) / (T.ZONE_END - T.ZONE_START));
    if (Math.abs(t - T.ZONE_START) < dt) { msg('방귀 안개!', 1.2); SFX.fall(); }
    if (mode === 'play') { for (const p of P) playerStep(p, dt, p.bot ? botThink(p, dt) : readCtrl(p.ctrl)); collide(); }
    shotsTick(dt);
    if (pebbles.length < 4 && Math.random() < dt * 0.5) spawnPebble();
    const alive = P.filter(p => p.alive);
    if (mode === 'play' && (alive.length <= 1 || t >= T.ROUND_T)) endRound();
  }
  if (mode === 'result') { resT += dt; if (pressed.Enter || Object.values(padNow).some(g => g.p.start || g.p.dash) || (DEMO && resT > 3.5)) { if (round >= 3) { P.forEach(p => { p.points = 0; p.hits = 0; }); round = 0; } nextRound(); } if (pressed.Escape && round >= 3) { location.hash = ''; location.reload(); } }
  for (const p of P) poseTick(p, dt);
  zone.scale.set(zoneR, 1, zoneR); zone.visible = mode === 'play' && t > T.ZONE_START - 5; zoneMat.opacity = 0.18 + Math.sin(now / 300) * 0.05;
  piles.forEach(q => q.ring.material.opacity = 0.45 + Math.sin(now / 250) * 0.25);
  sea.position.y = T.SEA_Y + Math.sin(now / 900) * 0.05; foam.material.opacity = 0.35 + Math.sin(now / 700) * 0.15;
  partsTick(dt); camTick(dt); uiTick();
  if (msgT > 0 && (msgT -= dt) <= 0) $('msg').style.opacity = 0;
  for (const k in pressed) delete pressed[k];
  renderer.render(scene, camera); requestAnimationFrame(loop);
}
buildMap(); renderSlots(); requestAnimationFrame(loop);
window.__setE = (p, e) => { setExpr(p.M, e); p.exprT = 5; if (e === "taunt") say(p, LINES[0], 5); };
window.__game = { P, T, get mode() { return mode; }, get round() { return round; } };
