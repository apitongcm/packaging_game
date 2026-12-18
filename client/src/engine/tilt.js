// Tilt steering for phones/tablets held in landscape (like a steering wheel).
//   * Rotate the phone clockwise / counter-clockwise (wheel style)  -> steer right / left
//   * Pull the top edge toward you (screen turns downward)          -> brake   (can be inverted)
// The neutral pose is re-captured during the countdown and whenever the game resumes, so any comfortable grip works.
// All angles come from the gravity vector, expressed in screen axes, so it is correct for either landscape direction.
const DEG = 180 / Math.PI;
const wrap = (a) => ((a + 540) % 360) - 180;

// Sensitivity levels: roll angle (degrees) that is ignored around neutral, and the roll that gives full steering lock.
// A bigger "full" angle = a calmer, less twitchy wheel. 'normal' is the default.
export const SENSITIVITY = {
  low:    { deadzone: 5, full: 44 },
  normal: { deadzone: 4, full: 34 },
  high:   { deadzone: 3, full: 26 },
};

export const TILT = {
  curve: 1.2,     // >1 = gentle near the centre, stronger toward full lock (finer control for small corrections)
  brakeOn: 14,    // degrees of pitch that start braking
  brakeOff: 9,    // ...and the lower value at which braking stops (hysteresis stops flicker)
  smooth: 0.35,   // 0..1, higher = snappier, lower = steadier
  flat: 0.3,      // phone lying nearly flat: roll is undefined, so steering is neutral
};

export class TiltController {
  constructor() {
    this.listening = false; this.gotData = false;
    this.sx = 0; this.sy = 1; this.uz = 0;           // smoothed "up" vector in screen axes (right, up, out-of-screen)
    this.neutral = { roll: 0, pitch: 0 };
    this.flip = false; this.invertBrake = false; this.braking = false; this.level = 'normal';
    this.out = { steer: 0, brake: false, roll: 0, pitch: 0 };
  }

  /** iOS asks for permission and only from a tap; elsewhere this resolves true. Returns whether tilt may be used. */
  static async requestPermission() {
    const D = typeof window !== 'undefined' && window.DeviceOrientationEvent;
    if (!D) return false;
    if (typeof D.requestPermission === 'function') {
      // Only an explicit refusal counts. Some browsers answer 'prompt' here; if no data ever arrives the engine's
      // watchdog switches to on-screen buttons anyway.
      try { return (await D.requestPermission()) !== 'denied'; } catch { return false; }
    }
    return true;
  }

  setSensitivity(level) { if (SENSITIVITY[level]) this.level = level; }

  start() { if (!this.listening) { window.addEventListener('deviceorientation', this.onEvent); this.listening = true; } }
  stop() { if (this.listening) { window.removeEventListener('deviceorientation', this.onEvent); this.listening = false; } }

  onEvent = (e) => {
    if (e.beta == null || e.gamma == null) return;
    const b = e.beta / DEG, g = e.gamma / DEG;
    // World "up" in device axes (W3C Z-X'-Y'' Euler order).
    const ux = -Math.sin(g) * Math.cos(b), uy = Math.sin(b), uz = Math.cos(g) * Math.cos(b);
    // ...then into screen axes for the current screen rotation.
    const ang = (((screen.orientation?.angle ?? window.orientation ?? 0) % 360) + 360) % 360;
    let sx, sy;
    switch (Math.round(ang / 90) % 4) {
      case 1: sx = -uy; sy = ux; break;   // landscape, top of the phone to the left
      case 2: sx = -ux; sy = -uy; break;  // portrait upside down
      case 3: sx = uy; sy = -ux; break;   // landscape, top of the phone to the right
      default: sx = ux; sy = uy;          // portrait
    }
    if (!this.gotData) { this.sx = sx; this.sy = sy; this.uz = uz; this.gotData = true; return; }
    const k = TILT.smooth;
    this.sx += (sx - this.sx) * k; this.sy += (sy - this.sy) * k; this.uz += (uz - this.uz) * k;
  };

  angles() {
    const sx = this.flip ? -this.sx : this.sx, sy = this.flip ? -this.sy : this.sy, flat = Math.hypot(sx, sy);
    return { roll: flat > TILT.flat ? Math.atan2(-sx, sy) * DEG : this.neutral.roll, pitch: Math.atan2(this.uz, flat) * DEG };
  }

  /** Take the current pose as "neutral". Also fixes a 180-degree screen-rotation mismatch some browsers report. */
  calibrate() {
    if (!this.gotData) return;
    if (this.sy < -0.4) this.flip = true; else if (this.sy > 0.4) this.flip = false;
    const { roll, pitch } = this.angles();
    this.neutral = { roll, pitch }; this.braking = false;
    this.out = { steer: 0, brake: false, roll: 0, pitch: 0 };
  }

  /** -> { steer: -1..1, brake: bool, roll, pitch } (roll/pitch in degrees relative to neutral) */
  read() {
    if (!this.gotData) return this.out;
    const a = this.angles();
    const roll = wrap(a.roll - this.neutral.roll);
    let pitch = a.pitch - this.neutral.pitch; if (this.invertBrake) pitch = -pitch;
    const m = Math.abs(roll), { deadzone, full } = SENSITIVITY[this.level];
    const steer = m < deadzone ? 0 : Math.sign(roll) * Math.pow(Math.min(1, (m - deadzone) / (full - deadzone)), TILT.curve);
    const down = -pitch;
    this.braking = this.braking ? down > TILT.brakeOff : down > TILT.brakeOn;
    return (this.out = { steer, brake: this.braking, roll, pitch });
  }
}
