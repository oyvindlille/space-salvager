import { describe, expect, it } from 'vitest';
import { computeDifficultyScale } from './difficultyScaling';
import type { DifficultyScalingConfig } from '$game/config/schemas';

const config: DifficultyScalingConfig = {
  id: 'default',
  version: 1,
  perMinute: {
    enemyHealthPct: 0.1,
    enemyDamagePct: 0.05,
    spawnCountPct: 0.2,
    eliteChancePct: 0.02,
    bossHealthPct: 0.15,
  },
  eliteAffix: { healthMultiplier: 3, damageMultiplier: 2, scaleMultiplier: 1.6, xpMultiplier: 4 },
};

describe('computeDifficultyScale', () => {
  it('is a no-op multiplier set at t=0', () => {
    const scale = computeDifficultyScale(config, 0);
    expect(scale.healthMultiplier).toBe(1);
    expect(scale.damageMultiplier).toBe(1);
    expect(scale.spawnRateMultiplier).toBe(1);
    expect(scale.eliteChanceBonus).toBe(0);
    expect(scale.bossHealthMultiplier).toBe(1);
  });

  it('scales linearly with elapsed minutes', () => {
    const scale = computeDifficultyScale(config, 2 * 60_000);
    expect(scale.healthMultiplier).toBeCloseTo(1.2);
    expect(scale.damageMultiplier).toBeCloseTo(1.1);
    expect(scale.spawnRateMultiplier).toBeCloseTo(1.4);
    expect(scale.eliteChanceBonus).toBeCloseTo(0.04);
    expect(scale.bossHealthMultiplier).toBeCloseTo(1.3);
  });

  it('never lets spawnRateMultiplier collapse below the floor', () => {
    const negativeConfig: DifficultyScalingConfig = {
      ...config,
      perMinute: { ...config.perMinute, spawnCountPct: -5 },
    };
    const scale = computeDifficultyScale(negativeConfig, 10 * 60_000);
    expect(scale.spawnRateMultiplier).toBe(0.2);
  });
});
