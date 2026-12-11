import * as THREE from 'three';
import { FBXLoader } from 'three/examples/jsm/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
(async () => {
const N = +(location.hash.slice(1) || 70);
const o = await new FBXLoader().loadAsync('../assets/PlayerOld.fbx');
const tex = await new THREE.TextureLoader().loadAsync('../assets/PlayerOld.jpg'); tex.colorSpace = THREE.SRGBColorSpace;
let sk; o.traverse(c => { if (c.isSkinnedMesh) sk = c; });
const g = sk.geometry; const P = g.attributes.position, U = g.attributes.uv, SI = g.attributes.skinIndex, SW = g.attributes.skinWeight;
g.computeBoundingBox(); const bb = g.boundingBox, sz = bb.getSize(new THREE.Vector3()), cell = Math.max(sz.x, sz.y, sz.z) / N;
const map = new Map(), rep = [], sum = [], cnt = [], vid = new Int32Array(P.count);
for (let i = 0; i < P.count; i++) { const k = Math.floor((P.getX(i) - bb.min.x) / cell) + ',' + Math.floor((P.getY(i) - bb.min.y) / cell) + ',' + Math.floor((P.getZ(i) - bb.min.z) / cell); let v = map.get(k); if (v === undefined) { v = rep.length; map.set(k, v); rep.push(i); sum.push([0, 0, 0]); cnt.push(0); } vid[i] = v; sum[v][0] += P.getX(i); sum[v][1] += P.getY(i); sum[v][2] += P.getZ(i); cnt[v]++; }
const idx = g.index ? g.index.array : null, T = idx ? idx.length / 3 : P.count / 3, tris = [], seen = new Set();
for (let t = 0; t < T; t++) { const a = vid[idx ? idx[t * 3] : t * 3], b = vid[idx ? idx[t * 3 + 1] : t * 3 + 1], c = vid[idx ? idx[t * 3 + 2] : t * 3 + 2]; if (a === b || b === c || a === c) continue; const key = [a, b, c].sort((x, y) => x - y).join(','); if (seen.has(key)) continue; seen.add(key); tris.push(a, b, c); }
const n = rep.length, pos = new Float32Array(n * 3), uv = new Float32Array(n * 2), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
for (let v = 0; v < n; v++) { const i = rep[v]; pos.set([sum[v][0] / cnt[v], sum[v][1] / cnt[v], sum[v][2] / cnt[v]], v * 3); if (U) uv.set([U.getX(i), U.getY(i)], v * 2); si.set([SI.getX(i), SI.getY(i), SI.getZ(i), SI.getW(i)], v * 4); sw.set([SW.getX(i), SW.getY(i), SW.getZ(i), SW.getW(i)], v * 4); }
const ng = new THREE.BufferGeometry(); ng.setAttribute('position', new THREE.BufferAttribute(pos, 3)); ng.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); ng.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); ng.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); ng.setIndex(tris); ng.computeVertexNormals();
sk.geometry = ng; sk.material = new THREE.MeshStandardMaterial({ map: tex, roughness: 1 });
const anims = [o.animations[0], o.animations[2]].map((a, i) => { a.name = i ? 'idle' : 'walk'; return a; });
const glb = await new GLTFExporter().parseAsync(o, { binary: true, animations: anims });
let s = ''; const u8 = new Uint8Array(glb); for (let i = 0; i < u8.length; i += 32768) s += String.fromCharCode.apply(null, u8.subarray(i, i + 32768));
window.OUT = { tris: tris.length / 3, verts: n, b64: btoa(s) };
})().catch(e => window.OUT = { err: e.message });
