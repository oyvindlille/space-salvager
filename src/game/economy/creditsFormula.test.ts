import { describe, expect, it } from 'vitest';
import { calculateCredits } from './creditsFormula';
import type { EconomyConfig } from '$game/config/schemas';

const economy: EconomyConfig = {
  id: 'default',
  version: 1,
  creditsBase: 10,
  creditsPerSecondSurvived: 0.5,
  creditsPerKill: 1,
  creditsPerWaveCleared: 25,
  creditsDifficultyBonusPct: 0.5,
};

describe('calculateCredits', () => {
  it('sums base, survival time, kills, and waves cleared', () => {
    const credits = calculateCredits(economy, { durationMs: 60_000, kills: 10, wavesCleared: 1 });
    expect(credits).toBe(10 + 30 + 10 + 25);
  });

  it('returns the base amount for a run with no progress', () => {
    const credits = calculateCredits(economy, { durationMs: 0, kills: 0, wavesCleared: 0 });
    expect(credits).toBe(economy.creditsBase);
  });

  it('defaults to a 1x difficulty multiplier when omitted (no bonus)', () => {
    const withoutMultiplier = calculateCredits(economy, {
      durationMs: 0,
      kills: 0,
      wavesCleared: 0,
    });
    const withExplicit1x = calculateCredits(economy, {
      durationMs: 0,
      kills: 0,
      wavesCleared: 0,
      difficultyMultiplier: 1,
    });
    expect(withoutMultiplier).toBe(withExplicit1x);
  });

  it('scales the payout up when the run ended at a higher difficulty multiplier', () => {
    const base = calculateCredits(economy, { durationMs: 0, kills: 0, wavesCleared: 0 });
    const scaled = calculateCredits(economy, {
      durationMs: 0,
      kills: 0,
      wavesCleared: 0,
      difficultyMultiplier: 2,
    });
    // difficultyBonus = 1 + 0.5 * (2 - 1) = 1.5
    expect(scaled).toBe(Math.round(base * 1.5));
  });
});
