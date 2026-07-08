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
});
