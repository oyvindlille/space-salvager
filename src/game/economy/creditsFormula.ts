import type { EconomyConfig } from '$game/config/schemas';

export interface CreditsInput {
  durationMs: number;
  kills: number;
  wavesCleared: number;
  /** `DifficultyScale.healthMultiplier` (or similar) at the moment the run ended — 1 at t=0,
   * growing over time per `DifficultyScalingConfig`. Optional/defaults to 1 for callers (and
   * existing tests) that don't track it. */
  difficultyMultiplier?: number;
}

/**
 * Pure Credits payout formula per `EconomyConfig`, formalized in Phase 4: a base curve driven by
 * survival time / kills / waves cleared, then scaled up by how much the difficulty had ramped by
 * the time the run ended (`economy.creditsDifficultyBonusPct`) — a run that died at minute 15 into
 * scaled-up difficulty pays out more than an equally long run that never scaled.
 */
export function calculateCredits(economy: EconomyConfig, input: CreditsInput): number {
  const secondsSurvived = input.durationMs / 1000;
  const base =
    economy.creditsBase +
    secondsSurvived * economy.creditsPerSecondSurvived +
    input.kills * economy.creditsPerKill +
    input.wavesCleared * economy.creditsPerWaveCleared;
  const difficultyMultiplier = input.difficultyMultiplier ?? 1;
  const difficultyBonus = 1 + economy.creditsDifficultyBonusPct * (difficultyMultiplier - 1);
  return Math.round(base * difficultyBonus);
}
