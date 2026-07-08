import { describe, expect, it } from 'vitest';
import type { RunEndedPayload } from './gameBridge';
import { computeLeaderboardScore } from './leaderboardService';

describe('computeLeaderboardScore', () => {
  const summary: RunEndedPayload = {
    durationMs: 120_000,
    waveReached: 3,
    kills: 50,
    damageDone: 1000,
    creditsEarned: 200,
  };

  it('weights wave, kills, sector, and duration', () => {
    expect(computeLeaderboardScore(summary, 2)).toBe(50 * 10 + 3 * 100 + 2 * 500 + 120);
  });
});
