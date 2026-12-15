import * as THREE from 'three';
import { makeLabel } from './labels.js';

const RADIUS = 34;

export class Pickups {
  constructor(scene, track) {
    this.list = [];
    const w3 = track.width / 3;
    // Item blocks: full-width rows
    [18, 66, 116, 168].forEach((s) => [-1, 0, 1].forEach((l) => this.addItem(scene, track.pointAt(s, l * w3))));
    // HBM components: short lines in one lane
    [[52, 0], [84, 2], [130, 1], [176, 0]].forEach(([s, lane]) => [0, 4, 8].forEach((d) => this.addChip(scene, track.pointAt(s + d, (lane - 1) * w3))));
  }

  addItem(scene, p) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(26, 26, 26), new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xfacc15, emissiveIntensity: 0.6, transparent: true, opacity: 0.85 }));
    const q = makeLabel('?', { color: '#fff7ed', font: 60, h: 20, bg: 'rgba(0,0,0,0)' }); m.add(q);
    m.position.set(p.x, 20, p.y); scene.add(m);
    this.list.push({ type: 'item', mesh: m, x: p.x, z: p.y, active: true, respawnAt: 0 });
  }

  addChip(scene, p) {
    const g = new THREE.Group();
    const mat = (c) => new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.6 });
    [0, 1, 2].forEach((i) => { const d = new THREE.Mesh(new THREE.BoxGeometry(24, 5, 24), mat(i % 2 ? 0xc084fc : 0xa855f7)); d.position.y = i * 7; g.add(d); });
    [[-8, -8], [8, -8], [-8, 8], [8, 8]].forEach(([x, z]) => { const t = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.4, 20, 6), mat(0xfacc15)); t.position.set(x, 7, z); g.add(t); });
    g.position.set(p.x, 16, p.y); scene.add(g);
    this.list.push({ type: 'hbm', mesh: g, x: p.x, z: p.y, active: true, respawnAt: 0 });
  }

  update(clock, now) {
    for (const p of this.list) {
      if (!p.active && now >= p.respawnAt) { p.active = true; p.mesh.visible = true; }
      p.mesh.rotation.y = clock * 1.8;
      p.mesh.position.y = (p.type === 'item' ? 20 : 16) + Math.sin(clock * 2.5 + p.x) * 3;
    }
  }

  /** Returns the types ('item' | 'hbm') collected by a kart at (x,z). `canTakeItem` false ignores item blocks. */
  collect(x, z, now, canTakeItem) {
    const got = [];
    for (const p of this.list) {
      if (!p.active || (p.type === 'item' && !canTakeItem)) continue;
      const dx = p.x - x, dz = p.z - z;
      if (dx * dx + dz * dz < RADIUS * RADIUS) {
        p.active = false; p.mesh.visible = false; p.respawnAt = now + (p.type === 'item' ? 6 : 9); got.push(p.type);
      }
    }
    return got;
  }
}
