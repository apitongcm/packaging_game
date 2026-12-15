// Interposer Traffic Jam: pure rules, shared by engine (and the server in a multiplayer build).
export const CONGESTION = {
  speedFactor: 0.45,     // -55% inside a congested lane
  relievedFactor: 0.75,  // with Signal Optimization the penalty shrinks to -25%
  warning: 3,            // seconds of warning before the jam becomes active
  duration: 12,          // seconds the jam stays active
  length: 24,            // samples (~1 km of road)
  leadSamples: 40,       // how far ahead of the player the zone is placed
  firstDelay: 14, gapMin: 16, gapMax: 26,
};
const mod = (a, n) => ((a % n) + n) % n;

export const laneOf = (lat, width) => { const w = width / 3; return lat < -w / 2 ? 0 : lat > w / 2 ? 2 : 1; };
export const laneLat = (lane, width) => (lane - 1) * (width / 3);

export function createCongestionEvent(startSample, now, rand = Math.random) {
  const free = Math.floor(rand() * 3);
  return {
    start: startSample, len: CONGESTION.length, free,
    lanes: [0, 1, 2].filter((l) => l !== free),
    warnAt: now, activeAt: now + CONGESTION.warning, endsAt: now + CONGESTION.warning + CONGESTION.duration,
  };
}
export const phaseOf = (ev, now) => (!ev ? 'none' : now < ev.activeAt ? 'warning' : now < ev.endsAt ? 'active' : 'done');
export const inZone = (ev, s, n) => mod(s - ev.start, n) < ev.len;
export const densityAt = (ev, now) => Math.min(1, Math.max(0.5, 0.75 + 0.22 * Math.sin((now - ev.warnAt) * 1.9)));
