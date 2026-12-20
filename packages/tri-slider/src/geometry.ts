/**
 * The three shares of a tri-slider, in corner order: `[a, b, c]`, where `a` is
 * the bottom-left corner, `b` the bottom-right corner and `c` the top corner.
 * The shares are each between 0 and 1 and add up to 1.
 */
export type TriValue = readonly [a: number, b: number, c: number];

/** A point in the slider's own coordinates: `x` and `y` both run from 0 to 1 across its box. */
export interface Point {
  x: number;
  y: number;
}

/** The height of an equilateral triangle with sides of length 1. */
export const TRIANGLE_HEIGHT: number = Math.sqrt(3) / 2;

/** One third each: the centre of the triangle. */
export const CENTER: TriValue = [1 / 3, 1 / 3, 1 / 3];

/** The centre and the midpoint of each side, which the knob snaps to by default. */
export const DEFAULT_SNAP_POINTS: readonly TriValue[] = [
  CENTER,
  [0.5, 0.5, 0],
  [0, 0.5, 0.5],
  [0.5, 0, 0.5],
];

const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

/**
 * Makes any three numbers a valid value: negative and non-finite numbers count
 * as 0, and the rest are scaled to add up to 1. Three zeros give the centre.
 */
export function normalize(value: readonly number[]): TriValue {
  const [a = 0, b = 0, c = 0] = value.map((n) => (Number.isFinite(n) && n > 0 ? n : 0));
  const sum = a + b + c;
  if (sum === 0) return CENTER;
  return [a / sum, b / sum, c / sum];
}

/** Whether two values are the same, to within `epsilon` per share. */
export function isSameValue(left: TriValue, right: TriValue, epsilon = 1e-9): boolean {
  return (
    Math.abs(left[0] - right[0]) <= epsilon &&
    Math.abs(left[1] - right[1]) <= epsilon &&
    Math.abs(left[2] - right[2]) <= epsilon
  );
}

/**
 * The closest point on the triangle (the probability simplex) to any three
 * numbers that add up to 1. The triangle is equilateral, so this is also the
 * closest point on screen.
 */
function projectOntoTriangle([a, b, c]: readonly [number, number, number]): TriValue {
  // Michelot's algorithm: subtract the same amount from every share, dropping
  // shares that go negative, until the rest add up to 1.
  const shares = [a, b, c];
  let active = [0, 1, 2];
  for (;;) {
    const shift = (active.reduce((sum, i) => sum + (shares[i] ?? 0), 0) - 1) / active.length;
    const next = active.filter((i) => (shares[i] ?? 0) - shift > 0);
    if (next.length === active.length) {
      const result = [0, 0, 0];
      for (const i of active) result[i] = (shares[i] ?? 0) - shift;
      return [result[0] ?? 0, result[1] ?? 0, result[2] ?? 0];
    }
    active = next;
  }
}

/** Where the knob sits in the triangle for a value. */
export function pointFromValue([, b, c]: TriValue): Point {
  // Barycentric coordinates: a * (0, 1) + b * (1, 1) + c * (0.5, 0), with y
  // measured downwards as a fraction of the triangle's height.
  return { x: b + c / 2, y: 1 - c };
}

/** The value for a point in the triangle; points outside it give the value of the closest edge point. */
export function valueFromPoint({ x, y }: Point): TriValue {
  const c = 1 - y;
  const b = x - c / 2;
  return projectOntoTriangle([1 - b - c, b, c]);
}

/** Where the knob sits on the line in two-way mode: from 0 (all `a`) to 1 (all `b`). */
export function linePositionFromValue([a, b]: TriValue): number {
  const total = a + b;
  return total === 0 ? 0.5 : b / total;
}

/**
 * The value for a position on the line in two-way mode. The line divides
 * whatever `a` and `b` share between them; `c` keeps its share.
 */
export function valueFromLinePosition(position: number, c: number): TriValue {
  const t = clamp(position, 0, 1);
  return [(1 - c) * (1 - t), (1 - c) * t, c];
}

/** The first snap point within `threshold` of the value in every share, or the value itself. */
export function snap(value: TriValue, points: readonly TriValue[], threshold: number): TriValue {
  return points.find((point) => isSameValue(value, point, threshold)) ?? value;
}
