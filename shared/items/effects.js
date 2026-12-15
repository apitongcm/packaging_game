import { CONGESTION } from '../events/congestion.js';

export function initEffects(k, baseSpeed = 1) {
  k.effects = []; k.shield = false; k.shieldUntil = 0; k.congested = false; k.baseSpeed = baseSpeed;
}
export const hasEffect = (k, id) => k.effects.some((e) => e.def.id === id);

export function addEffect(k, def, now) {
  k.effects = k.effects.filter((e) => e.def.id !== def.id);
  k.effects.push({ def, until: now + def.duration });
}

/** Expire effects and recompute the physics multipliers (k.state.mods). */
export function updateEffects(k, now) {
  k.effects = k.effects.filter((e) => e.until > now);
  if (k.shield && now > k.shieldUntil) k.shield = false;
  let speed = k.baseSpeed, accel = 1, steer = 1;
  for (const e of k.effects) { const m = e.def.mods || {}; speed *= m.speed ?? 1; accel *= m.accel ?? 1; steer *= m.steer ?? 1; }
  if (k.congested) speed *= hasEffect(k, 'signalOpt') ? CONGESTION.relievedFactor : CONGESTION.speedFactor;
  Object.assign(k.state.mods, { speed, accel, steer });
}

/** Apply an item. Returns what happened so the engine can show feedback. */
export function applyItem(user, def, target, now) {
  if (def.kind === 'buff') {
    if (def.shield) { user.shield = true; user.shieldUntil = now + def.duration; return {}; }
    if (def.cleanse) { user.effects = user.effects.filter((e) => e.def.kind !== 'debuff'); return { cleansed: true }; }
    if (def.tsvJump) return { jump: def.tsvJump };
    addEffect(user, def, now); return {};
  }
  if (!target) return { noTarget: true };
  if (target.shield) { target.shield = false; return { blocked: true }; }
  addEffect(target, def, now);
  return { hit: true };
}
