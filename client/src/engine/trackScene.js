import * as THREE from 'three';
import { PHYSICS } from '@shared/config/gameConfig.js';
import { makeLabel } from './labels.js';

const mod = (a, n) => ((a % n) + n) % n;

function rng(seed) {
  let a = seed;
  return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}

/** Flat strip along the centre line between lateral offsets latA < latB, for samples [from, to). */
export function ribbon(track, latA, latB, y, material, { from = 0, to = track.n, keep = null } = {}) {
  const pos = [], idx = []; let v = 0;
  const vtx = (p, t, lat) => [p.x - t.y * lat, y, p.y + t.x * lat];
  for (let i = from; i < to; i++) {
    if (keep && !keep(i)) continue;
    const ia = mod(i, track.n), ib = mod(i + 1, track.n);
    const a = track.points[ia], b = track.points[ib], ta = track.tangents[ia], tb = track.tangents[ib];
    pos.push(...vtx(a, ta, latA), ...vtx(a, ta, latB), ...vtx(b, tb, latA), ...vtx(b, tb, latB));
    idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); v += 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function wall(track, lat, height, material) {
  const pos = [], idx = []; let v = 0;
  for (let i = 0; i < track.n; i++) {
    const a = track.points[i], b = track.points[(i + 1) % track.n], ta = track.tangents[i], tb = track.tangents[(i + 1) % track.n];
    const pa = [a.x - ta.y * lat, a.y + ta.x * lat], pb = [b.x - tb.y * lat, b.y + tb.x * lat];
    pos.push(pa[0], 0, pa[1], pa[0], height, pa[1], pb[0], 0, pb[1], pb[0], height, pb[1]);
    idx.push(v, v + 1, v + 2, v + 1, v + 3, v + 2); v += 4;
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(idx); geo.computeVertexNormals();
  return new THREE.Mesh(geo, material);
}

function pcbTexture() {
  const S = 1024, c = document.createElement('canvas'); c.width = c.height = S;
  const g = c.getContext('2d'), r = rng(11);
  g.fillStyle = '#050b16'; g.fillRect(0, 0, S, S);
  g.strokeStyle = '#0b2036'; g.lineWidth = 2;
  for (let i = 0; i <= S; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, S); g.moveTo(0, i); g.lineTo(S, i); g.stroke(); }
  const cols = ['#0e7490', '#1d4ed8', '#6d28d9', '#15803d'];
  for (let i = 0; i < 70; i++) {
    let x = Math.floor(r() * 16) * 64, y = Math.floor(r() * 16) * 64; const col = cols[Math.floor(r() * 4)];
    g.strokeStyle = col; g.fillStyle = col; g.globalAlpha = 0.55; g.lineWidth = 5;
    g.beginPath(); g.moveTo(x, y); g.arc(x, y, 8, 0, 7); g.moveTo(x, y);
    for (let s = 0; s < 3; s++) { const a = Math.floor(r() * 8) * Math.PI / 4, l = (1 + Math.floor(r() * 3)) * 64; x += Math.cos(a) * l; y += Math.sin(a) * l; g.lineTo(x, y); }
    g.stroke(); g.beginPath(); g.arc(x, y, 8, 0, 7); g.fill(); g.globalAlpha = 1;
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  return t;
}

function checkerTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 64;
  const g = c.getContext('2d');
  for (let y = 0; y < 2; y++) for (let x = 0; x < 8; x++) { g.fillStyle = (x + y) % 2 ? '#ffffff' : '#0b1220'; g.fillRect(x * 32, y * 32, 32, 32); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function buildTrack(scene, track) {
  const hw = track.halfWidth, w3 = track.width / 3;
  const wallOff = hw + PHYSICS.barrierMargin + PHYSICS.kartRadius;
  const std = (color, o = {}) => new THREE.MeshStandardMaterial({ color, side: THREE.DoubleSide, ...o });

  const tex = pcbTexture(); tex.repeat.set(5, 4);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(7500, 6000), new THREE.MeshBasicMaterial({ map: tex }));
  ground.rotation.x = -Math.PI / 2; ground.position.set(track.world.width / 2, -1, track.world.height / 2);
  scene.add(ground);

  scene.add(ribbon(track, -wallOff, wallOff, 0.8, std(0x0a1628, { roughness: 1 })));              // run-off (slow zone)
  scene.add(ribbon(track, -hw, hw, 1.6, std(0x111827, { roughness: 0.85, metalness: 0.2 })));      // asphalt
  const neon = new THREE.MeshBasicMaterial({ color: 0x22d3ee, side: THREE.DoubleSide });
  scene.add(ribbon(track, -hw - 5, -hw, 2.2, neon), ribbon(track, hw, hw + 5, 2.2, neon));         // neon edges
  const lane = new THREE.MeshBasicMaterial({ color: 0x2c4a6e, side: THREE.DoubleSide });
  const dash = (i) => i % 4 < 2;
  scene.add(ribbon(track, -w3 / 2 - 1.5, -w3 / 2 + 1.5, 2.1, lane, { keep: dash }), ribbon(track, w3 / 2 - 1.5, w3 / 2 + 1.5, 2.1, lane, { keep: dash }));
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf43f5e, emissive: 0xf43f5e, emissiveIntensity: 0.7, side: THREE.DoubleSide });
  scene.add(wall(track, -wallOff, 16, wallMat), wall(track, wallOff, 16, wallMat));

  const start = new THREE.Mesh(new THREE.PlaneGeometry(track.width, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: checkerTexture() }));
  const p = track.pointAt(0);
  start.position.set(p.x, 2.6, p.y); start.rotation.y = -(p.heading + Math.PI / 2);
  scene.add(start);
}

/** Arch over the road at a given sample; used for quiz gates. */
export function buildGate(track, sample, text) {
  const p = track.pointAt(sample), g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: 0xa855f7, emissive: 0xa855f7, emissiveIntensity: 0.8 });
  const off = track.halfWidth + 14;
  [-off, off].forEach((z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(10, 90, 10), mat); m.position.set(0, 45, z); g.add(m); });
  const beam = new THREE.Mesh(new THREE.BoxGeometry(10, 12, off * 2 + 10), mat); beam.position.set(0, 90, 0); g.add(beam);
  const label = makeLabel(text, { color: '#e9d5ff', h: 26 }); label.position.set(0, 120, 0); g.add(label);
  g.position.set(p.x, 0, p.y); g.rotation.y = -p.heading;
  return g;
}
