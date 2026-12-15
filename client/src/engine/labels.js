import * as THREE from 'three';

/** Canvas-text billboard sprite. `h` = world height of the sprite. */
export function makeLabel(text, { color = '#22d3ee', font = 44, h = 24, bg = 'rgba(3,7,18,0.78)' } = {}) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d');
  const f = `bold ${font}px Orbitron, system-ui, sans-serif`;
  ctx.font = f;
  c.width = Math.ceil(ctx.measureText(text).width) + 44; c.height = font + 28;
  ctx.font = f;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, c.width, c.height);
  ctx.strokeStyle = color; ctx.lineWidth = 4; ctx.strokeRect(2, 2, c.width - 4, c.height - 4);
  ctx.fillStyle = color; ctx.textBaseline = 'middle'; ctx.fillText(text, 22, c.height / 2 + 2);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false }));
  spr.scale.set((c.width / c.height) * h, h, 1);
  return spr;
}
