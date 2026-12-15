// Minimal event bus: engine -> React (race:state, race:countdown, race:finished, toast, quiz:open, quiz:result, popup)
class Emitter {
  constructor() { this.l = new Map(); }
  on(t, f) { (this.l.get(t) || this.l.set(t, new Set()).get(t)).add(f); }
  off(t, f) { this.l.get(t)?.delete(f); }
  emit(t, p) { this.l.get(t)?.forEach((f) => f(p)); }
}
export const eventBus = new Emitter();
