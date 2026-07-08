import { describe, expect, it } from 'vitest';
import { createRng, rngInt, weightedPick } from './rng';

describe('createRng', () => {
  it('is deterministic for a given seed', () => {
    const a = createRng(42);
    const b = createRng(42);
    const sequenceA = Array.from({ length: 5 }, () => a());
    const sequenceB = Array.from({ length: 5 }, () => b());
    expect(sequenceA).toEqual(sequenceB);
  });

  it('produces different sequences for different seeds', () => {
    const a = createRng(1);
    const b = createRng(2);
    expect(a()).not.toEqual(b());
  });

  it('produces values in [0, 1)', () => {
    const rng = createRng(7);
    for (let i = 0; i < 1000; i += 1) {
      const value = rng();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });
});

describe('rngInt', () => {
  it('stays within [min, max] inclusive', () => {
    const rng = createRng(3);
    for (let i = 0; i < 500; i += 1) {
      const value = rngInt(rng, 2, 5);
      expect(value).toBeGreaterThanOrEqual(2);
      expect(value).toBeLessThanOrEqual(5);
    }
  });
});

describe('weightedPick', () => {
  it('only ever picks indices with positive representation over many samples', () => {
    const rng = createRng(9);
    const weights = [1, 0, 3];
    const counts = [0, 0, 0];
    for (let i = 0; i < 1000; i += 1) {
      counts[weightedPick(rng, weights)] += 1;
    }
    expect(counts[1]).toBe(0);
    expect(counts[2]).toBeGreaterThan(counts[0]);
  });
});
