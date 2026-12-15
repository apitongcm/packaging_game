const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const DIFFICULTY = { easy: [0.78, 0.86], normal: [0.86, 0.95], hard: [0.94, 1.02] };

export function createBot(difficulty = 'normal') {
  const [a, b] = DIFFICULTY[difficulty] || DIFFICULTY.normal;
  const lane = (Math.random() - 0.5) * 100;
  return { laneOffset: lane, baseLane: lane, speedMul: a + Math.random() * (b - a), aware: false };
}

export function botInput(kart, track, bot) {
  const look = 5 + Math.floor(Math.abs(kart.speed) / 90);
  const i = (Math.floor(kart.s) + look) % track.n;
  const p = track.points[i], t = track.tangents[i];
  const tx = p.x - t.y * bot.laneOffset, ty = p.y + t.x * bot.laneOffset;
  let diff = Math.atan2(ty - kart.y, tx - kart.x) - kart.heading;
  diff = Math.atan2(Math.sin(diff), Math.cos(diff));
  const sharp = Math.abs(diff);
  let throttle = sharp > 1.0 ? 0.35 : sharp > 0.5 ? 0.7 : 1;
  if (kart.speed > 380 && sharp > 0.4) throttle = -0.2;
  return { throttle, steer: clamp(diff * 2, -1, 1) };
}
