import { describe, expect, it } from 'vitest';
import { computeIdleRewards } from './idleRewards';
import type { IdleConfig } from '$game/config/schemas';

const config: IdleConfig = {
  id: 'default',
  version: 1,
  offlineCapMs: 8 * 3_600_000,
  offlineCapPremiumMs: 24 * 3_600_000,
  baseCreditsPerHour: 10,
  baseResearchPerHour: 2,
  lastRunHeuristicWeight: 0.5,
};

describe('computeIdleRewards', () => {
  it('pays base Credits/Research rates over the elapsed time when there is no Crew or last run', () => {
    const result = computeIdleRewards(config, {
      rawElapsedMs: 3_600_000,
      crew: { creditsPerHour: 0, researchPerHour: 0 },
      lastRun: null,
      hasPremium: false,
    });
    expect(result.cappedElapsedMs).toBe(3_600_000);
    expect(result.creditsEarned).toBe(10);
    expect(result.researchEarned).toBe(2);
  });

  it('clamps elapsed time to the 8h cap when not premium', () => {
    const result = computeIdleRewards(config, {
      rawElapsedMs: 20 * 3_600_000,
      crew: { creditsPerHour: 0, researchPerHour: 0 },
      lastRun: null,
      hasPremium: false,
    });
    expect(result.cappedElapsedMs).toBe(8 * 3_600_000);
    expect(result.creditsEarned).toBe(80);
  });

  it('extends the cap to 24h when premium', () => {
    const result = computeIdleRewards(config, {
      rawElapsedMs: 20 * 3_600_000,
      crew: { creditsPerHour: 0, researchPerHour: 0 },
      lastRun: null,
      hasPremium: true,
    });
    expect(result.cappedElapsedMs).toBe(20 * 3_600_000);
    expect(result.creditsEarned).toBe(200);
  });

  it('adds Crew flat rates on top of the base rate', () => {
    const result = computeIdleRewards(config, {
      rawElapsedMs: 3_600_000,
      crew: { creditsPerHour: 40, researchPerHour: 8 },
      lastRun: null,
      hasPremium: false,
    });
    expect(result.creditsEarned).toBe(50);
    expect(result.researchEarned).toBe(10);
  });

  it('folds in a weighted last-run-pace heuristic bonus', () => {
    // last run earned 3600 credits over 1 hour -> 3600 credits/hour pace, weighted 0.5 -> +1800/hr
    const result = computeIdleRewards(config, {
      rawElapsedMs: 3_600_000,
      crew: { creditsPerHour: 0, researchPerHour: 0 },
      lastRun: { creditsEarned: 3600, durationMs: 3_600_000 },
      hasPremium: false,
    });
    expect(result.creditsEarned).toBe(10 + 1800);
  });

  it('never returns a negative elapsed time for a negative input', () => {
    const result = computeIdleRewards(config, {
      rawElapsedMs: -1000,
      crew: { creditsPerHour: 0, researchPerHour: 0 },
      lastRun: null,
      hasPremium: false,
    });
    expect(result.cappedElapsedMs).toBe(0);
    expect(result.creditsEarned).toBe(0);
  });
});
