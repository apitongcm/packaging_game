// Central, configurable game constants. Shared by client and (Phase 2) server.
export const PHYSICS = {
  maxSpeed: 560,        // px/s
  accel: 480,           // px/s^2
  brake: 900,
  reverseMax: 180,
  drag: 0.8,            // on-track drag coefficient (1/s)
  offTrackMaxFactor: 0.45,
  offTrackDrag: 2.4,
  turnRate: 2.7,        // rad/s at full steer
  steerResponse: 10,    // how quickly steering input is smoothed
  kartRadius: 20,
  barrierMargin: 60,    // run-off distance beyond the track edge before the wall
  wallDamping: 6,       // speed lost per second while touching the wall
  kartBounce: 0.5,
};

export const RACE = {
  // Where the quiz gates sit on the track, as sample indices (the track has 192 per lap). One gate = one question per lap
  // (about every 13-15 s of racing). Add more numbers for more questions, e.g. [40, 100, 150] = three per lap.
  quizGateSamples: [100],
  laps: 3,
  countdownSeconds: 3,
  maxPlayers: 6,
  endGraceSeconds: 3,   // wait after the last human finishes
};

// Used from Phase 4 on (server-authoritative). Placement points already used by the results screen.
export const SCORING = {
  placePoints: [100, 80, 60, 40, 30, 20],
  quizCorrect: 20,
  hbmComponent: 10,
  congestionNavigated: 15,
};

export const KART_COLORS = [
  { name: 'Cyan Volt',   hex: 0x22d3ee },
  { name: 'Red Surge',   hex: 0xf43f5e },
  { name: 'Green Gate',  hex: 0x22c55e },
  { name: 'Purple Via',  hex: 0xa855f7 },
  { name: 'Yellow Bump', hex: 0xfacc15 },
  { name: 'Blue Die',    hex: 0x3b82f6 },
];
