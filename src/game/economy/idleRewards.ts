import type { IdleConfig } from '$game/config/schemas';

export interface CrewIdleRates {
  /** Flat idle Credits/hour accrued from Crew levels (`crew_quartermaster` etc.). */
  creditsPerHour: number;
  /** Flat idle Research/hour accrued from Crew levels (`crew_analyst` etc.). */
  researchPerHour: number;
}

export interface LastRunHeuristic {
  creditsEarned: number;
  durationMs: number;
}

export interface IdleRewardInput {
  /** Raw wall-clock ms since the player was last seen (`now - lastSeenAt`), uncapped. */
  rawElapsedMs: number;
  crew: CrewIdleRates;
  /** Most recently completed run, used as a "if that pace continued" heuristic bonus — `null` if
   * the player has never completed a run. */
  lastRun: LastRunHeuristic | null;
  hasPremium: boolean;
}

export interface IdleRewardResult {
  /** `min(rawElapsedMs, cap)` — the cap is 8h normally, 24h with `hasPremium`. */
  cappedElapsedMs: number;
  creditsEarned: number;
  researchEarned: number;
}

/**
 * Computes offline Credits/Research earned since the player was last seen, per `spec.md`'s Idle
 * Mechanics section: capped at 8h (24h premium), driven by Crew's flat idle rates plus a heuristic
 * bonus from the last run's pace (`IdleConfig.lastRunHeuristicWeight`). Ads-double is handled by the
 * caller (`OfflineRewardDialog`) multiplying this result by 2 — not modeled here since ads don't
 * exist until Phase 6.
 */
export function computeIdleRewards(config: IdleConfig, input: IdleRewardInput): IdleRewardResult {
  const cap = input.hasPremium ? config.offlineCapPremiumMs : config.offlineCapMs;
  const cappedElapsedMs = Math.max(0, Math.min(input.rawElapsedMs, cap));
  const hours = cappedElapsedMs / 3_600_000;

  const lastRunCreditsPerHour = input.lastRun
    ? (input.lastRun.creditsEarned / Math.max(1, input.lastRun.durationMs)) * 3_600_000
    : 0;

  const creditsPerHour =
    config.baseCreditsPerHour +
    input.crew.creditsPerHour +
    lastRunCreditsPerHour * config.lastRunHeuristicWeight;
  const researchPerHour = config.baseResearchPerHour + input.crew.researchPerHour;

  return {
    cappedElapsedMs,
    creditsEarned: Math.round(creditsPerHour * hours),
    researchEarned: Math.round(researchPerHour * hours),
  };
}
