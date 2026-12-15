// Track definitions: closed loop of control points (Catmull-Rom spline) + road width.
export const TRACKS = {
  interposerHighway: {
    id: 'interposerHighway',
    name: 'Silicon Interposer Highway',
    world: { width: 3000, height: 1900 },
    width: 230,
    samplesPerSegment: 16,
    // Start/finish line sits at the first control point, heading east.
    controlPoints: [
      [700, 350], [1400, 300], [2100, 330], [2600, 560], [2700, 1000], [2400, 1400],
      [1900, 1500], [1500, 1250], [1100, 1450], [600, 1500], [300, 1150], [350, 700],
    ],
  },
};
