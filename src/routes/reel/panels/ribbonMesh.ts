type Knot = readonly [x: number, y: number, z: number, twist: number];

export interface RibbonShape {
  /** Interleaved position (3), normal (3), distance along the film, side (-1 to 1). */
  vertices: Float32Array;
  count: number;
  frameLength: number;
  reelRadius: number;
  /** Distance along the film to the middle of the flat stretch. */
  gate: number;
}

interface RibbonPath {
  before: Knot[];
  /** The one flat stretch: a picture here faces the viewer square on. */
  gate: Knot;
  /** Downhill lean of the flat stretch, so it stays part of the sweep. */
  slope: number;
  after: Knot[];
  half: number;
  reelRadius: number;
}

const SAMPLES = 300;
const TURN = Math.PI * 2;
/** Flat for more than one picture, so the film can run on and one is always facing. */
const GATE_FRAMES = 1.4;
/** Frame length over film width: a 16:10 picture between two sprocket rails. */
const FRAME_PER_WIDTH = 1.15;

/** Units are scene heights, origin in the middle, z towards the viewer. */
function path(aspect: number): RibbonPath {
  const w = aspect / 2;
  if (aspect < 0.8) {
    const reelRadius = 0.34 * aspect;
    return {
      reelRadius,
      half: 0.084,
      before: [
        [-w - 0.02, 0.3, -0.3, 0],
        [-w * 0.55, 0.325, -0.12, 0.05],
        [w * 0.25, 0.28, 0.08, 0.25],
        [w * 0.66, 0.17, 0.12, 0.9],
        [w * 0.05, 0.09, 0, 2.5],
        [-w * 0.6, 0.01, -0.04, 3.8],
        [-w * 0.78, -0.12, 0.15, 5.3],
      ],
      gate: [w * 0.08, -0.19, 0.5, TURN],
      slope: -0.16,
      after: [
        [w * 1.05, -0.27, 0.4, TURN + 0.4],
        [w * 1.7, -0.4, 0.2, TURN + 0.6],
      ],
    };
  }
  return {
    reelRadius: 0.34,
    half: 0.142,
    before: [
      [-w + 0.02, 0.29, -0.35, 0],
      [-w + 0.4, 0.3, -0.2, 0.02],
      [-w * 0.42, 0.24, 0.02, 0.05],
    ],
    gate: [w * 0.01, -0.02, 0.36, 0],
    slope: -0.36,
    after: [
      [w * 0.39, -0.26, 0.2, 0.8],
      [w * 0.5, -0.15, -0.1, 2.4],
      [w * 0.58, 0.07, -0.22, 3.75],
      [w * 0.69, 0.22, -0.06, 5],
      [w * 0.86, 0.17, 0.2, 6],
      [w * 1.06, -0.02, 0.4, 6.35],
      [w * 1.45, -0.24, 0.4, 6.5],
    ],
  };
}

/** A Hermite curve through the knots, held straight through the gate. */
function spline(knots: Knot[], gate: number, t: number): Knot {
  const scaled = t * (knots.length - 1);
  const index = Math.min(knots.length - 2, Math.floor(scaled));
  const f = scaled - index;
  const slope = (i: number, k: number) => {
    if (i === gate || i === gate + 1) return knots[gate + 1]![k]! - knots[gate]![k]!;
    const next = knots[Math.min(knots.length - 1, i + 1)]!;
    return (next[k]! - knots[Math.max(0, i - 1)]![k]!) / 2;
  };
  const [from, to] = [knots[index]!, knots[index + 1]!];
  return [0, 1, 2, 3].map(
    (k) =>
      from[k]! * (2 * f ** 3 - 3 * f ** 2 + 1) +
      slope(index, k) * (f ** 3 - 2 * f ** 2 + f) +
      to[k]! * (3 * f ** 2 - 2 * f ** 3) +
      slope(index + 1, k) * (f ** 3 - f ** 2),
  ) as unknown as Knot;
}

const cross = (a: number[], b: number[]) => [
  a[1]! * b[2]! - a[2]! * b[1]!,
  a[2]! * b[0]! - a[0]! * b[2]!,
  a[0]! * b[1]! - a[1]! * b[0]!,
];
const dot = (a: number[], b: number[]) => a.reduce((sum, v, i) => sum + v * b[i]!, 0);
const unit = (v: number[]) => {
  const length = Math.hypot(...v) || 1;
  return v.map((value) => value / length);
};

/** Lays a flat strip along the path, rolled about its own direction by the twist. */
export function buildRibbon(aspect: number): RibbonShape {
  const { before, gate, slope, after, half, reelRadius } = path(aspect);
  const frameLength = half * 2 * FRAME_PER_WIDTH;
  const [x, y, z, twist] = gate;
  const reach = (frameLength * GATE_FRAMES) / 2;
  const [run, fall] = [Math.cos(slope) * reach, Math.sin(slope) * reach];
  const knots: Knot[] = [
    ...before,
    [x - run, y - fall, z, twist],
    [x + run, y + fall, z, twist],
    ...after,
  ];
  const entry = before.length;
  const gateAt = (entry + 0.5) / (knots.length - 1);

  let distance = 0;
  let up = [0, 1, 0];
  const points = Array.from({ length: SAMPLES + 1 }, (_, i) =>
    spline(knots, entry, i / SAMPLES),
  );
  const spine = points.map((at, i) => {
    const behind = points[Math.max(0, i - 1)]!;
    const ahead = points[Math.min(SAMPLES, i + 1)]!;
    distance += Math.hypot(at[0] - behind[0], at[1] - behind[1], at[2] - behind[2]);
    const tangent = unit([
      ahead[0] - behind[0],
      ahead[1] - behind[1],
      ahead[2] - behind[2],
    ]);
    // Carried along from sample to sample, so the strip never flips on a steep bend.
    const facing = unit(cross(tangent, up));
    up = unit(cross(facing, tangent));
    return { t: i / SAMPLES, at, tangent, facing, up, distance };
  });

  // The bends roll the strip a little on their own; undone by the time it is in the gate.
  const middle = spine[Math.round(gateAt * SAMPLES)]!;
  const upright = [-Math.sin(slope), Math.cos(slope), 0];
  const drift =
    Math.atan2(dot(upright, middle.facing), dot(upright, middle.up)) - (twist % TURN);

  const vertices = new Float32Array(spine.length * 2 * 8);
  spine.forEach(({ t, at, tangent, facing, up: level, distance: along }, i) => {
    const roll = at[3] + drift * Math.min(1, t / (entry / (knots.length - 1)));
    const [cos, sin] = [Math.cos(roll), Math.sin(roll)];
    const across = level.map((value, axis) => value * cos + facing[axis]! * sin);
    const normal = unit(cross(tangent, across));
    for (const side of [-1, 1]) {
      vertices.set(
        [
          at[0] + across[0]! * half * side,
          at[1] + across[1]! * half * side,
          at[2] + across[2]! * half * side,
          normal[0]!,
          normal[1]!,
          normal[2]!,
          along,
          side,
        ],
        (i * 2 + (side + 1) / 2) * 8,
      );
    }
  });

  return {
    vertices,
    count: spine.length * 2,
    frameLength,
    reelRadius,
    gate: middle.distance,
  };
}
