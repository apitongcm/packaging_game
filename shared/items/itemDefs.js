// Data-driven items. Durations/cooldowns are configurable here.
// mods: multipliers applied to speed / accel / steer while the effect is active.
export const ITEMS = {
  hbmTurbo: { id: 'hbmTurbo', name: 'HBM Turbo Boost', kind: 'buff', icon: '🚀', color: '#22d3ee', duration: 5, cooldown: 6, mods: { speed: 1.5, accel: 1.4 },
    desc: 'HBM stacks DRAM dies and feeds the GPU through a very wide bus. More bandwidth means more speed: +50% for 5 s.' },
  tsvExpress: { id: 'tsvExpress', name: 'TSV Express', kind: 'buff', icon: '🕳️', color: '#facc15', duration: 0, cooldown: 6, tsvJump: 14,
    desc: 'Through-silicon vias run straight up through the dies, so signals skip the long horizontal detour. Jump ahead on the track.' },
  hybridShield: { id: 'hybridShield', name: 'Hybrid Bonding Shield', kind: 'buff', icon: '🛡️', color: '#22c55e', duration: 15, cooldown: 6, shield: true,
    desc: 'Hybrid bonding joins copper pads directly, with no solder, for denser and sturdier connections. Blocks the next debuff.' },
  signalOpt: { id: 'signalOpt', name: 'Signal Optimization', kind: 'buff', icon: '📡', color: '#3b82f6', duration: 8, cooldown: 6,
    desc: 'Smarter routing eases congestion on limited interposer wiring. Congestion penalties are reduced for 8 s.' },
  thermalMgmt: { id: 'thermalMgmt', name: 'Thermal Management', kind: 'buff', icon: '❄️', color: '#67e8f9', duration: 0, cooldown: 6, cleanse: true,
    desc: 'Heat spreaders, thermal paste and cooling pull heat out of the stack. Removes all active slowdowns.' },
  routingCongestion: { id: 'routingCongestion', name: 'Routing Congestion', kind: 'debuff', icon: '🚦', color: '#f43f5e', duration: 4, cooldown: 6, mods: { speed: 0.6 },
    desc: 'Too many signals for too few wiring tracks: -40% speed for 4 s on the kart ahead.' },
  thermalThrottle: { id: 'thermalThrottle', name: 'Thermal Throttling', kind: 'debuff', icon: '🔥', color: '#fb923c', duration: 5, cooldown: 6, mods: { speed: 0.65 },
    desc: 'Stacked dies trap heat, so chips slow themselves down to stay safe: -35% speed for 5 s.' },
  microBump: { id: 'microBump', name: 'Micro-Bump Defect', kind: 'debuff', icon: '🔩', color: '#f43f5e', duration: 5, cooldown: 6, mods: { accel: 0.45 },
    desc: 'A flawed micro-bump weakens one tiny die-to-die connection: acceleration drops for 5 s.' },
  signalIntegrity: { id: 'signalIntegrity', name: 'Signal Integrity Warning', kind: 'debuff', icon: '📉', color: '#a855f7', duration: 5, cooldown: 6, mods: { steer: 0.55 },
    desc: 'Noise and crosstalk blur the signal: steering responsiveness drops for 5 s.' },
  dieStackFailure: { id: 'dieStackFailure', name: 'Die Stack Failure', kind: 'debuff', icon: '💥', color: '#ef4444', duration: 3, cooldown: 6, mods: { speed: 0.5 },
    desc: 'One bad die drags down the whole stack: -50% speed for 3 s.' },
};
export const ITEM_IDS = Object.keys(ITEMS);

export const QUIZ_BOOST = { id: 'quizBoost', name: 'Quiz Boost', kind: 'buff', icon: '🧠', duration: 2.5, mods: { speed: 1.25 } };

/** Catch-up weighting: trailing karts get more boosts, the leader more shields. */
export function rollItem(rank, rand = Math.random) {
  const w = ITEM_IDS.map((id) => {
    let x = 1;
    if (rank >= 4 && (id === 'hbmTurbo' || id === 'tsvExpress')) x = 3;
    if (rank === 1 && (id === 'hybridShield' || id === 'thermalMgmt')) x = 2;
    return x;
  });
  let r = rand() * w.reduce((a, b) => a + b, 0);
  for (let i = 0; i < w.length; i++) { r -= w[i]; if (r <= 0) return ITEM_IDS[i]; }
  return ITEM_IDS[0];
}
