import * as THREE from 'three';

// Low-poly original kart, facing +X (right side = +Z).
export function createKartMesh(color) {
  const g = new THREE.Group();
  const mat = (c, e = 0) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.4, metalness: 0.3, emissive: c, emissiveIntensity: e });
  const add = (geo, m, x, y, z) => { const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  add(new THREE.BoxGeometry(46, 9, 24), mat(color, 0.3), 0, 10, 0);
  add(new THREE.BoxGeometry(16, 6, 18), mat(color, 0.3), 27, 8, 0);
  add(new THREE.BoxGeometry(16, 8, 13), mat(0x0b1220), -3, 17, 0);
  add(new THREE.BoxGeometry(4, 12, 32), mat(color, 0.3), -24, 17, 0);
  add(new THREE.BoxGeometry(8, 2, 20), mat(0xffffff, 0.6), 33, 12, 0);
  const wheelGeo = new THREE.CylinderGeometry(7, 7, 7, 16); wheelGeo.rotateX(Math.PI / 2);
  [[15, 7, 15], [15, 7, -15], [-15, 7, 15], [-15, 7, -15]].forEach(([x, y, z]) => add(wheelGeo, mat(0x05080f), x, y, z));
  const shield = add(new THREE.SphereGeometry(38, 24, 16), new THREE.MeshBasicMaterial({ color: 0x22c55e, transparent: true, opacity: 0.28, depthWrite: false }), 0, 14, 0);
  const flameGeo = new THREE.ConeGeometry(7, 28, 12); flameGeo.rotateZ(Math.PI / 2);
  const flame = add(flameGeo, new THREE.MeshBasicMaterial({ color: 0x38bdf8 }), -38, 11, 0);
  shield.visible = false; flame.visible = false;
  g.userData = { shield, flame };
  return g;
}
