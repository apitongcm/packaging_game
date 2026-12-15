import * as THREE from 'three';
import { laneLat } from '@shared/events/congestion.js';
import { ribbon } from './trackScene.js';
import { makeLabel } from './labels.js';

export class CongestionVisual {
  constructor(scene, track) { this.scene = scene; this.track = track; this.group = null; this.cars = []; }

  show(ev) {
    this.hide();
    const { track } = this, w3 = track.width / 3, g = new THREE.Group(), to = ev.start + ev.len;
    const strip = (lane, color, op) => g.add(ribbon(track, laneLat(lane, track.width) - w3 / 2, laneLat(lane, track.width) + w3 / 2, 3, new THREE.MeshBasicMaterial({ color, transparent: true, opacity: op, side: THREE.DoubleSide, depthWrite: false }), { from: ev.start, to }));
    ev.lanes.forEach((lane) => {
      strip(lane, 0xf43f5e, 0.32);
      for (let s = ev.start + 1; s < to; s += 3) {
        const p = track.pointAt(s + (lane % 2) * 1.2, laneLat(lane, track.width));
        const m = new THREE.Mesh(new THREE.BoxGeometry(34, 14, 20), new THREE.MeshStandardMaterial({ color: 0x7f1d1d, emissive: 0xf43f5e, emissiveIntensity: 0.6 }));
        m.position.set(p.x, 9, p.y); m.rotation.y = -p.heading; g.add(m); this.cars.push(m);
      }
      const l = makeLabel('CONGESTED', { color: '#fda4af', h: 20 }); const lp = track.pointAt(ev.start, laneLat(lane, track.width)); l.position.set(lp.x, 70, lp.y); g.add(l);
    });
    strip(ev.free, 0x22d3ee, 0.3);
    const fl = makeLabel('SILICON BRIDGE BYPASS', { color: '#67e8f9', h: 22 }); const fp = track.pointAt(ev.start, laneLat(ev.free, track.width)); fl.position.set(fp.x, 85, fp.y); g.add(fl);
    this.scene.add(g); this.group = g;
  }

  hide() {
    if (!this.group) return;
    this.scene.remove(this.group);
    this.group.traverse((o) => { o.geometry?.dispose?.(); });
    this.group = null; this.cars = [];
  }

  update(clock) { this.cars.forEach((m, i) => { m.material.emissiveIntensity = 0.45 + 0.35 * Math.sin(clock * 5 + i); }); }
}
