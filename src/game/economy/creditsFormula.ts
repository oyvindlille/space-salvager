import type { EconomyConfig } from '$game/config/schemas';

export interface CreditsInput {
  durationMs: number;
  kills: number;
  wavesCleared: number;
}

/** Pure Credits payout formula per `EconomyConfig` — placeholder curve, full tuning lands in Phase 4. */
export function calculateCredits(economy: EconomyConfig, input: CreditsInput): number {
  const secondsSurvived = input.durationMs / 1000;
  return Math.round(
    economy.creditsBase +
      secondsSurvived * economy.creditsPerSecondSurvived +
      input.kills * economy.creditsPerKill +
      input.wavesCleared * economy.creditsPerWaveCleared,
  );
}
