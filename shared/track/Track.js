// Pure geometry helper (no Phaser, no DOM) so the server can reuse it.
const mod = (a, n) => ((a % n) + n) % n;

function catmull(a, b, c, d, t) {
  const t2 = t * t, t3 = t2 * t;
  return 0.5 * (2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t2 + (-a + 3 * b - 3 * c + d) * t3);
}

export class Track {
  constructor(def) {
    this.def = def;
    this.name = def.name;
    this.width = def.width;
    this.halfWidth = def.width / 2;
    this.world = def.world;

    const cp = def.controlPoints, m = cp.length, spp = def.samplesPerSegment;
    const pts = [];
    for (let i = 0; i < m; i++) {
      const p0 = cp[mod(i - 1, m)], p1 = cp[i], p2 = cp[(i + 1) % m], p3 = cp[(i + 2) % m];
      for (let s = 0; s < spp; s++) {
        const t = s / spp;
        pts.push({ x: catmull(p0[0], p1[0], p2[0], p3[0], t), y: catmull(p0[1], p1[1], p2[1], p3[1], t) });
      }
    }
    this.points = pts;
    this.n = pts.length;
    this.tangents = pts.map((p, i) => {
      const q = pts[(i + 1) % this.n];
      const dx = q.x - p.x, dy = q.y - p.y, l = Math.hypot(dx, dy) || 1;
      return { x: dx / l, y: dy / l };
    });
  }

  /** Closest point on the centre line. `hint` (sample index) limits the search to a window for speed + robustness. */
  nearest(x, y, hint = null, window = 24) {
    let best = null;
    const test = (i) => {
      const a = this.points[i], b = this.points[(i + 1) % this.n];
      const abx = b.x - a.x, aby = b.y - a.y, len2 = abx * abx + aby * aby || 1;
      let t = ((x - a.x) * abx + (y - a.y) * aby) / len2;
      t = t < 0 ? 0 : t > 1 ? 1 : t;
      const cx = a.x + abx * t, cy = a.y + aby * t;
      const d2 = (x - cx) * (x - cx) + (y - cy) * (y - cy);
      if (!best || d2 < best.d2) best = { index: i, t, cx, cy, d2 };
    };
    if (hint == null) for (let i = 0; i < this.n; i++) test(i);
    else for (let o = -window; o <= window; o++) test(mod(Math.floor(hint) + o, this.n));
    best.dist = Math.sqrt(best.d2);
    best.s = best.index + best.t; // fractional sample position along the loop
    return best;
  }

  /** Signed lateral offset of (x,y) from the centre line: negative = driver's left, positive = right. */
  lateral(x, y, q) { const t = this.tangents[q.index]; return (x - q.cx) * -t.y + (y - q.cy) * t.x; }

  /** Point at fractional sample position s with lateral offset lat. */
  pointAt(s, lat = 0) {
    const fl = Math.floor(s), f = s - fl, i = mod(fl, this.n);
    const a = this.points[i], b = this.points[(i + 1) % this.n], t = this.tangents[i];
    return { x: a.x + (b.x - a.x) * f - t.y * lat, y: a.y + (b.y - a.y) * f + t.x * lat, heading: Math.atan2(t.y, t.x) };
  }

  /** Starting grid: 2 karts per row, behind the start line. */
  gridPosition(slot) {
    const row = Math.floor(slot / 2), odd = slot % 2;
    const i = mod(-(4 + row * 4 + odd * 2), this.n);
    const p = this.points[i], t = this.tangents[i];
    const side = odd ? 1 : -1, off = this.width * 0.22;
    return { x: p.x - t.y * side * off, y: p.y + t.x * side * off, heading: Math.atan2(t.y, t.x) };
  }
}
