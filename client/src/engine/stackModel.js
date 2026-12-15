import * as THREE from 'three';
import { makeLabel } from './labels.js';

/** Giant 2.5D package landmark in the infield: substrate, interposer, micro-bumps, GPU die and 4 HBM stacks with TSVs. */
export function buildHbmLandmark(scene, cx, cz) {
  const g = new THREE.Group(); g.position.set(cx, 0, cz);
  const std = (c, e = 0.2, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.5, metalness: 0.3, emissive: c, emissiveIntensity: e, ...o });
  const box = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); g.add(m); return m; };
  const label = (t, x, y, z, color, h = 18) => { const l = makeLabel(t, { color, h }); l.position.set(x, y, z); g.add(l); };

  box(660, 8, 430, std(0x14532d, 0.15), 0, 4, 0);                      // organic substrate
  box(570, 10, 360, std(0x0e7490, 0.3), 0, 13, 0);                     // silicon interposer
  const bumpGeo = new THREE.SphereGeometry(2.4, 8, 6), bumpMat = std(0xfacc15, 0.7);
  const bumps = new THREE.InstancedMesh(bumpGeo, bumpMat, 700);
  const dummy = new THREE.Object3D(); let b = 0;
  const footprints = [[-115, 115, -100, 100], [155, 225, -105, 105], [-225, -155, -105, 105]];
  for (const [x0, x1, z0, z1] of footprints) for (let x = x0; x <= x1; x += 10) for (let z = z0; z <= z1; z += 10) { if (b >= 700) break; dummy.position.set(x, 19, z); dummy.updateMatrix(); bumps.setMatrixAt(b++, dummy.matrix); }
  bumps.count = b; g.add(bumps);                                       // micro-bumps

  box(230, 22, 200, std(0x1e3a8a, 0.45), 0, 31, 0);                    // GPU die
  box(160, 3, 130, std(0x3b82f6, 0.9), 0, 43, 0);

  const pillars = [];
  const layerMat = [std(0xa855f7, 0.35), std(0xc084fc, 0.35)];
  const H0 = 22, LAYER = 12, GAP = 3, N = 8;
  const stackTop = H0 + 8 + N * (LAYER + GAP);
  [[-190, -70], [-190, 70], [190, -70], [190, 70]].forEach(([sx, sz]) => {
    box(78, 8, 78, std(0x6d28d9, 0.5), sx, H0 + 4, sz);                // base logic die
    for (let i = 0; i < N; i++) box(70, LAYER, 70, layerMat[i % 2], sx, H0 + 8 + i * (LAYER + GAP) + LAYER / 2, sz); // DRAM dies
    [[-26, -26], [26, -26], [-26, 26], [26, 26]].forEach(([dx, dz]) => {
      const h = stackTop - H0;
      const cyl = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 2.6, h, 8), std(0xfacc15, 0.9)); cyl.position.set(sx + dx, H0 + h / 2, sz + dz); g.add(cyl);   // TSV
      const pulse = new THREE.Mesh(new THREE.SphereGeometry(4.2, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); g.add(pulse);
      pillars.push({ pulse, x: sx + dx, z: sz + dz, base: H0, h, off: Math.random() * 100 });
    });
  });

  label('GPU DIE', 0, 80, 0, '#93c5fd', 22);
  label('HBM STACK: 8 DRAM DIES + BASE DIE', -190, stackTop + 30, 0, '#d8b4fe', 20);
  label('HBM STACK', 190, stackTop + 30, 0, '#d8b4fe', 20);
  label('TSVs: vertical wires', 190, stackTop - 30, 110, '#facc15', 16);
  label('SILICON INTERPOSER (2.5D)', 0, 40, -215, '#67e8f9', 18);
  label('MICRO-BUMPS', 0, 22, 150, '#fde68a', 16);
  label('ORGANIC SUBSTRATE', 0, 20, 245, '#86efac', 16);
  scene.add(g);

  return {
    update(t) {
      for (const p of pillars) { p.pulse.position.set(p.x, p.base + ((t * 55 + p.off) % p.h), p.z); }
    },
  };
}
