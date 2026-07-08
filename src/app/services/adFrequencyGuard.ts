/** Minimum gap between interstitial impressions per spec (15 minutes). */
export const INTERSTITIAL_MIN_INTERVAL_MS = 15 * 60 * 1000;

export interface InterstitialGuardInput {
  nowMs: number;
  lastInterstitialAtMs: number | null;
  /** True while Phaser run loop is active (not pause/menu). */
  inGameplay: boolean;
  /** True when a run is about to start (e.g. Loadout → Start Run) — spec: never immediately before a run. */
  runStartingSoon: boolean;
}

/** Pure predicate — interstitials must never fire during gameplay or inside the 15-minute cooldown. */
export function canShowInterstitial(input: InterstitialGuardInput): boolean {
  if (input.inGameplay) return false;
  if (input.runStartingSoon) return false;
  if (input.lastInterstitialAtMs == null) return true;
  return input.nowMs - input.lastInterstitialAtMs >= INTERSTITIAL_MIN_INTERVAL_MS;
}
