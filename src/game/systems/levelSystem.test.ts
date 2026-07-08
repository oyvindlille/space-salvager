import { describe, expect, it } from 'vitest';
import { LevelSystem, xpToNextLevel } from './levelSystem';

describe('xpToNextLevel', () => {
  it('increases monotonically with level', () => {
    for (let level = 1; level < 30; level += 1) {
      expect(xpToNextLevel(level + 1)).toBeGreaterThan(xpToNextLevel(level));
    }
  });
});

describe('LevelSystem', () => {
  it('does not level up before the threshold is reached', () => {
    const system = new LevelSystem();
    const levelUps = system.addXp(xpToNextLevel(1) - 1);
    expect(levelUps).toBe(0);
    expect(system.level).toBe(1);
  });

  it('levels up exactly once when xp meets the threshold, carrying over the remainder', () => {
    const system = new LevelSystem();
    const threshold = xpToNextLevel(1);
    const levelUps = system.addXp(threshold + 5);
    expect(levelUps).toBe(1);
    expect(system.level).toBe(2);
    expect(system.xp).toBe(5);
  });

  it('handles multi-level jumps from a single large xp gain', () => {
    const system = new LevelSystem();
    const bigGain = xpToNextLevel(1) + xpToNextLevel(2) + xpToNextLevel(3) + 1;
    const levelUps = system.addXp(bigGain);
    expect(levelUps).toBe(3);
    expect(system.level).toBe(4);
  });

  it('reset returns to level 1 with zero xp', () => {
    const system = new LevelSystem();
    system.addXp(xpToNextLevel(1) + 1);
    system.reset();
    expect(system.level).toBe(1);
    expect(system.xp).toBe(0);
  });
});
