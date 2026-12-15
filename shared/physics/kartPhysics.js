// Deterministic, framework-free kart physics. Phase 2: the server runs the same code.
import { PHYSICS } from '../config/gameConfig.js';

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function createKartState(id, track, slot) {
  const g = track.gridPosition(slot);
  const q = track.nearest(g.x, g.y);
  return {
    id, slot,
    x: g.x, y: g.y, heading: g.heading,
    speed: 0, steer: 0,
    onTrack: true, wallHit: false,
    mods: { speed: 1, accel: 1, steer: 1 }, // hook for buffs/debuffs (Phase 3)
    s: q.s,                 // position along the loop (in samples)
    progress: q.s - track.n, // continuous progress; 0 = start line, laps*n = finish
    finished: false, finishTime: null,
  };
}

/** input: { throttle: -1..1, steer: -1..1 } */
export function stepKart(k, input, dt, track, P = PHYSICS) {
  const m = k.mods;
  const throttle = clamp(input.throttle || 0, -1, 1);
  const steerIn = clamp(input.steer || 0, -1, 1);

  // Longitudinal
  const maxSp = P.maxSpeed * m.speed * (k.onTrack ? 1 : P.offTrackMaxFactor);
  if (throttle > 0) k.speed += (k.speed < 0 ? P.brake : P.accel * m.accel) * throttle * dt;
  else if (throttle < 0) k.speed -= (k.speed > 0 ? P.brake : P.accel * 0.6 * m.accel) * -throttle * dt;
  k.speed -= k.speed * (k.onTrack ? P.drag : P.offTrackDrag) * dt;
  if (k.speed > maxSp) k.speed -= (k.speed - maxSp) * Math.min(1, 6 * dt);
  k.speed = Math.max(k.speed, -P.reverseMax);

  // Steering (needs speed to turn; reverses when going backwards)
  k.steer += (steerIn - k.steer) * Math.min(1, P.steerResponse * dt);
  const grip = clamp(Math.abs(k.speed) / 180, 0, 1) * (1 - 0.25 * Math.min(1, Math.abs(k.speed) / P.maxSpeed));
  k.heading += k.steer * P.turnRate * m.steer * grip * Math.sign(k.speed) * dt;

  // Move
  k.x += Math.cos(k.heading) * k.speed * dt;
  k.y += Math.sin(k.heading) * k.speed * dt;

  // Track query (windowed around last known position)
  let q = track.nearest(k.x, k.y, k.s);
  k.onTrack = q.dist <= track.halfWidth;

  // Barrier: clamp to the wall and bleed speed
  const limit = track.halfWidth + P.barrierMargin;
  k.wallHit = q.dist > limit;
  if (k.wallHit) {
    const nx = (k.x - q.cx) / q.dist, ny = (k.y - q.cy) / q.dist;
    k.x = q.cx + nx * limit;
    k.y = q.cy + ny * limit;
    k.speed *= Math.exp(-P.wallDamping * dt);
    q = track.nearest(k.x, k.y, k.s);
  }

  // Lap progress (handles wrap-around and driving backwards)
  let delta = q.s - k.s;
  if (delta > track.n / 2) delta -= track.n;
  else if (delta < -track.n / 2) delta += track.n;
  k.progress += delta;
  k.s = q.s;
}

/** Circle-vs-circle collisions with positional correction and an impulse along the contact normal. */
export function resolveKartCollisions(karts, P = PHYSICS) {
  const minD = P.kartRadius * 2;
  for (let i = 0; i < karts.length; i++) {
    for (let j = i + 1; j < karts.length; j++) {
      const a = karts[i], b = karts[j];
      const dx = b.x - a.x, dy = b.y - a.y, d2 = dx * dx + dy * dy;
      if (d2 >= minD * minD || d2 === 0) continue;
      const d = Math.sqrt(d2), nx = dx / d, ny = dy / d, overlap = minD - d;
      a.x -= nx * overlap / 2; a.y -= ny * overlap / 2;
      b.x += nx * overlap / 2; b.y += ny * overlap / 2;

      const hax = Math.cos(a.heading), hay = Math.sin(a.heading);
      const hbx = Math.cos(b.heading), hby = Math.sin(b.heading);
      const rel = (hbx * b.speed - hax * a.speed) * nx + (hby * b.speed - hay * a.speed) * ny;
      if (rel < 0) {
        const jImp = (-(1 + P.kartBounce) * rel) / 2;
        a.speed += -jImp * (nx * hax + ny * hay);
        b.speed += jImp * (nx * hbx + ny * hby);
      }
    }
  }
}
