import { describe, expect, it } from 'vitest';
import { canAffordNextLevel, costForLevel } from './costCurve';

describe('costForLevel', () => {
  it('returns baseCost at level 0', () => {
    expect(costForLevel(100, 1.5, 0)).toBe(100);
  });

  it('grows geometrically with level', () => {
    expect(costForLevel(100, 1.5, 1)).toBe(150);
    expect(costForLevel(100, 1.5, 2)).toBe(225);
  });
});

describe('canAffordNextLevel', () => {
  it('is false once at max level regardless of funds', () => {
    expect(canAffordNextLevel(5, 5, 100, 1.5, 1_000_000)).toBe(false);
  });

  it('is false when funds are short of the next level cost', () => {
    expect(canAffordNextLevel(0, 5, 100, 1.5, 50)).toBe(false);
  });

  it('is true when funds cover the next level cost', () => {
    expect(canAffordNextLevel(0, 5, 100, 1.5, 100)).toBe(true);
  });
});
