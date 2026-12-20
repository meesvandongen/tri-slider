import { describe, expect, it } from 'vite-plus/test';
import {
  CENTER,
  DEFAULT_SNAP_POINTS,
  linePositionFromValue,
  normalize,
  pointFromValue,
  snap,
  valueFromLinePosition,
  valueFromPoint,
  type TriValue,
} from '../src/geometry.ts';

const expectValue = (actual: TriValue, expected: readonly number[]) => {
  expect(actual).toHaveLength(3);
  actual.forEach((share, i) => expect(share).toBeCloseTo(expected[i] ?? Number.NaN, 9));
};

describe('pointFromValue', () => {
  it('puts each corner where it belongs', () => {
    expect(pointFromValue([1, 0, 0])).toEqual({ x: 0, y: 1 });
    expect(pointFromValue([0, 1, 0])).toEqual({ x: 1, y: 1 });
    expect(pointFromValue([0, 0, 1])).toEqual({ x: 0.5, y: 0 });
  });

  it('puts the centre at the centroid', () => {
    const { x, y } = pointFromValue(CENTER);
    expect(x).toBeCloseTo(0.5);
    expect(y).toBeCloseTo(2 / 3);
  });
});

describe('valueFromPoint', () => {
  it('inverts pointFromValue', () => {
    for (const value of [CENTER, [0.2, 0.3, 0.5], [0.7, 0.1, 0.2], [0, 0.4, 0.6]] as const) {
      expectValue(valueFromPoint(pointFromValue(value)), value);
    }
  });

  it('gives the closest point on the triangle for points outside it', () => {
    // Beyond each corner.
    expectValue(valueFromPoint({ x: -1, y: 2 }), [1, 0, 0]);
    expectValue(valueFromPoint({ x: 2, y: 2 }), [0, 1, 0]);
    expectValue(valueFromPoint({ x: 0.5, y: -1 }), [0, 0, 1]);
    // Below the bottom edge: straight up onto it.
    expectValue(valueFromPoint({ x: 0.25, y: 1.5 }), [0.75, 0.25, 0]);
    // The top-left corner of the box, left of the left edge.
    const value = valueFromPoint({ x: 0, y: 0 });
    expect(value[1]).toBeCloseTo(0);
    expect(value[0] + value[2]).toBeCloseTo(1);
  });

  it('always gives shares between 0 and 1 that add up to 1', () => {
    for (let x = -0.5; x <= 1.5; x += 0.1) {
      for (let y = -0.5; y <= 1.5; y += 0.1) {
        const value = valueFromPoint({ x, y });
        expect(value[0] + value[1] + value[2]).toBeCloseTo(1, 9);
        for (const share of value) {
          expect(share).toBeGreaterThanOrEqual(0);
          expect(share).toBeLessThanOrEqual(1);
        }
      }
    }
  });
});

describe('normalize', () => {
  it('scales the shares to add up to 1', () => {
    expectValue(normalize([1, 1, 2]), [0.25, 0.25, 0.5]);
    expectValue(normalize([0.33, 0.33, 0.33]), CENTER);
  });

  it('treats negative and missing numbers as 0', () => {
    expectValue(normalize([-1, 1, Number.NaN]), [0, 1, 0]);
    expectValue(normalize([0, 0, 0]), CENTER);
  });
});

describe('two-way mode', () => {
  it('divides the share of a and b, keeping c', () => {
    expectValue(valueFromLinePosition(0.25, 0.2), [0.6, 0.2, 0.2]);
    expectValue(valueFromLinePosition(-1, 0), [1, 0, 0]);
    expectValue(valueFromLinePosition(2, 0), [0, 1, 0]);
  });

  it('inverts linePositionFromValue', () => {
    expect(linePositionFromValue(valueFromLinePosition(0.3, 0.4))).toBeCloseTo(0.3);
    expect(linePositionFromValue([0, 0, 1])).toBe(0.5);
  });
});

describe('snap', () => {
  it('snaps to a nearby snap point', () => {
    expect(snap([0.34, 0.33, 0.33], DEFAULT_SNAP_POINTS, 0.02)).toBe(CENTER);
    expect(snap([0.49, 0.5, 0.01], DEFAULT_SNAP_POINTS, 0.02)).toEqual([0.5, 0.5, 0]);
  });

  it('leaves other values alone', () => {
    const value: TriValue = [0.4, 0.3, 0.3];
    expect(snap(value, DEFAULT_SNAP_POINTS, 0.02)).toBe(value);
  });
});
