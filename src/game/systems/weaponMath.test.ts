import { describe, expect, it } from 'vitest';
import {
  computeHomingVelocity,
  computeOrbitPosition,
  distanceToSegment,
  findChainTargets,
  findNearest,
  findWithinCone,
  findWithinRadius,
  findWithinSegment,
} from './weaponMath';

const t = (id: string, x: number, y: number) => ({ id, x, y });

describe('findNearest', () => {
  it('returns the closest candidate', () => {
    const candidates = [t('a', 10, 0), t('b', 3, 0), t('c', 20, 0)];
    expect(findNearest({ x: 0, y: 0 }, candidates)?.id).toBe('b');
  });

  it('returns null for no candidates', () => {
    expect(findNearest({ x: 0, y: 0 }, [])).toBeNull();
  });
});

describe('findWithinRadius', () => {
  it('filters candidates outside the radius', () => {
    const candidates = [t('near', 5, 0), t('far', 50, 0)];
    const result = findWithinRadius({ x: 0, y: 0 }, 10, candidates);
    expect(result.map((c) => c.id)).toEqual(['near']);
  });
});

describe('findWithinCone', () => {
  it('includes candidates within range and angle', () => {
    const candidates = [t('ahead', 10, 0), t('behind', -10, 0), t('side', 0, 10)];
    const result = findWithinCone({ x: 0, y: 0 }, 0, 45, 20, candidates);
    expect(result.map((c) => c.id)).toEqual(['ahead']);
  });

  it('excludes candidates beyond range even if within angle', () => {
    const candidates = [t('far', 100, 0)];
    const result = findWithinCone({ x: 0, y: 0 }, 0, 45, 20, candidates);
    expect(result).toHaveLength(0);
  });
});

describe('distanceToSegment', () => {
  it('is zero for a point on the segment', () => {
    expect(distanceToSegment({ x: 5, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(0);
  });

  it('measures perpendicular distance for a point beside the segment', () => {
    expect(distanceToSegment({ x: 5, y: 3 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(3);
  });

  it('clamps to the nearest endpoint beyond the segment', () => {
    expect(distanceToSegment({ x: 20, y: 0 }, { x: 0, y: 0 }, { x: 10, y: 0 })).toBeCloseTo(10);
  });

  it('falls back to point distance for a zero-length segment', () => {
    expect(distanceToSegment({ x: 3, y: 4 }, { x: 0, y: 0 }, { x: 0, y: 0 })).toBeCloseTo(5);
  });
});

describe('findWithinSegment', () => {
  it('includes candidates within half-width of the beam line', () => {
    const candidates = [t('onbeam', 5, 1), t('offbeam', 5, 20)];
    const result = findWithinSegment({ x: 0, y: 0 }, { x: 10, y: 0 }, 2, candidates);
    expect(result.map((c) => c.id)).toEqual(['onbeam']);
  });
});

describe('findChainTargets', () => {
  it('walks nearest-first up to maxJumps, never revisiting a target', () => {
    const candidates = [t('c1', 10, 0), t('c2', 20, 0), t('c3', 30, 0)];
    const result = findChainTargets({ x: 0, y: 0 }, candidates, 15, 2);
    expect(result.map((c) => c.id)).toEqual(['c1', 'c2']);
  });

  it('stops early when the next hop exceeds chain range', () => {
    const candidates = [t('c1', 10, 0), t('c2', 100, 0)];
    const result = findChainTargets({ x: 0, y: 0 }, candidates, 15, 5);
    expect(result.map((c) => c.id)).toEqual(['c1']);
  });

  it('stops when candidates run out', () => {
    const candidates = [t('c1', 10, 0)];
    const result = findChainTargets({ x: 0, y: 0 }, candidates, 50, 5);
    expect(result.map((c) => c.id)).toEqual(['c1']);
  });
});

describe('computeOrbitPosition', () => {
  it('places the point on the circle at angle 0', () => {
    const pos = computeOrbitPosition({ x: 100, y: 100 }, 50, 0);
    expect(pos.x).toBeCloseTo(150);
    expect(pos.y).toBeCloseTo(100);
  });

  it('places the point on the circle at angle PI/2', () => {
    const pos = computeOrbitPosition({ x: 0, y: 0 }, 10, Math.PI / 2);
    expect(pos.x).toBeCloseTo(0);
    expect(pos.y).toBeCloseTo(10);
  });
});

describe('computeHomingVelocity', () => {
  it('turns toward the target without exceeding the turn rate', () => {
    // Moving along +x, target is directly to the side (+y) — a 90-degree turn needed.
    const result = computeHomingVelocity(
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 0, y: 100 },
      100,
      Math.PI, // rad/sec — can turn PI radians in 1 second
      500, // half a second => max turn of PI/2
    );
    const heading = Math.atan2(result.y, result.x);
    expect(heading).toBeCloseTo(Math.PI / 2, 2);
  });

  it('snaps directly to the target when turn budget exceeds the required angle', () => {
    const result = computeHomingVelocity(
      { x: 0, y: 0 },
      { x: 100, y: 0 },
      { x: 0, y: 100 },
      50,
      Math.PI * 4,
      1000,
    );
    expect(result.x).toBeCloseTo(0, 5);
    expect(result.y).toBeCloseTo(50, 5);
  });

  it('preserves speed magnitude', () => {
    const result = computeHomingVelocity(
      { x: 0, y: 0 },
      { x: 30, y: 40 },
      { x: 10, y: 0 },
      50,
      1,
      16,
    );
    expect(Math.hypot(result.x, result.y)).toBeCloseTo(50, 5);
  });
});
