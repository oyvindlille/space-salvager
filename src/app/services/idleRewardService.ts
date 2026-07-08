import { get } from 'svelte/store';
import { getAdsService } from '$app/services/adsService';
import { db } from '$game/save/dexie';
import { loadGameConfig } from './configService';
import { playerStore } from '$app/stores/playerStore';
import { resolveCrewIdleRates } from './metaProgressionService';
import { computeIdleRewards, type IdleRewardResult } from '$game/economy/idleRewards';

/**
 * On app resume/load, computes offline Credits/Research earned since `PlayerRecord.lastSeenAt`
 * (Crew idle rates + a last-run-pace heuristic, capped at 8h/24h-premium per `spec.md`'s Idle
 * Mechanics section), grants them, and bumps `lastSeenAt` to now. Returns `null` if there's nothing
 * to show (first-ever launch, or the reward rounds to 0 Credits/Research) so `App.svelte` can skip
 * the `OfflineRewardDialog`.
 */
export async function computeAndGrantIdleRewards(): Promise<IdleRewardResult | null> {
  const player = get(playerStore);
  if (!player) return null;

  const now = Date.now();
  const rawElapsedMs = now - player.lastSeenAt;

  // Always bump lastSeenAt so a second call this session (or a page reload moments later) doesn't
  // re-grant the same window.
  const grantAndBump = async (result: IdleRewardResult) => {
    await playerStore.update((c) => ({
      lastSeenAt: now,
      credits: c.credits + result.creditsEarned,
      research: c.research + result.researchEarned,
    }));
  };

  if (rawElapsedMs <= 0) {
    await playerStore.update(() => ({ lastSeenAt: now }));
    return null;
  }

  const [idleConfig, crew] = await Promise.all([
    loadGameConfig().then((c) => c.idle.all()[0]),
    resolveCrewIdleRates(),
  ]);

  const lastRunRecord = await db.runHistory.orderBy('startedAt').last();
  const settings = await db.settings.get('settings');

  const result = computeIdleRewards(idleConfig, {
    rawElapsedMs,
    crew,
    lastRun: lastRunRecord
      ? { creditsEarned: lastRunRecord.creditsEarned, durationMs: lastRunRecord.durationMs }
      : null,
    hasPremium: settings?.hasPremium ?? false,
  });

  await grantAndBump(result);

  if (result.creditsEarned <= 0 && result.researchEarned <= 0) return null;
  return result;
}

/** Doubles an already-granted idle reward after a successful rewarded-ad callback. */
export async function doubleIdleReward(result: IdleRewardResult): Promise<boolean> {
  const settings = await db.settings.get('settings');
  const ads = getAdsService();
  const ctx = {
    adsRemoved: settings?.adsRemoved ?? false,
    inGameplay: false,
    runStartingSoon: false,
    offlineRewardOpen: true,
  };
  if (!ads.canOfferRewarded('double_offline_reward', ctx)) return false;

  const outcome = await ads.showRewarded('double_offline_reward');
  if (outcome !== 'rewarded') return false;

  await playerStore.update((current) => ({
    credits: current.credits + result.creditsEarned,
    research: current.research + result.researchEarned,
  }));
  return true;
}
