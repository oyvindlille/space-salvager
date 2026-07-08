import { loadGameConfig } from '$app/services/configService';
import { commandBridge } from '$app/services/gameBridge';
import {
  canOfferRewarded,
  getAdsService,
  type AdsContext,
  type RewardedAdOutcome,
  type RewardedPlacementId,
} from '$app/services/adsService';
import { metaStore } from '$app/stores/metaStore';
import { settingsStore } from '$app/stores/settingsStore';
import { get } from 'svelte/store';

export type LegendaryChestResult =
  | { kind: 'artifact'; artifactId: string; name: string }
  | { kind: 'all_owned' };

function buildAdsContext(overrides: Partial<AdsContext>): AdsContext {
  const settings = get(settingsStore);
  return {
    adsRemoved: settings?.adsRemoved ?? false,
    inGameplay: false,
    runStartingSoon: false,
    ...overrides,
  };
}

async function watchRewarded(
  placementId: RewardedPlacementId,
  ctx: Partial<AdsContext>,
): Promise<RewardedAdOutcome> {
  const ads = getAdsService();
  const context = buildAdsContext(ctx);
  if (!canOfferRewarded(placementId, context)) return 'error';
  const outcome = await ads.showRewarded(placementId);
  if (outcome === 'rewarded') {
    await metaStore.recordAdWatched();
  }
  return outcome;
}

export async function grantExtraLife(): Promise<boolean> {
  const outcome = await watchRewarded('extra_life', { extraLifeOfferOpen: true });
  if (outcome !== 'rewarded') return false;
  commandBridge.emit('extra-life', undefined);
  return true;
}

export function declineExtraLife(): void {
  commandBridge.emit('decline-extra-life', undefined);
}

export async function grantDoubleCredits(creditsEarned: number): Promise<boolean> {
  const outcome = await watchRewarded('double_credits', { onRunSummary: true });
  if (outcome !== 'rewarded') return false;
  await metaStore.recordBonusCredits(creditsEarned);
  return true;
}

export async function grantLegendaryChest(): Promise<LegendaryChestResult | null> {
  const outcome = await watchRewarded('legendary_chest', { onRunSummary: true });
  if (outcome !== 'rewarded') return null;

  const config = await loadGameConfig();
  const owned = new Set(get(metaStore)?.ownedArtifactIds ?? []);
  const unowned = config.artifacts.all().filter((a) => !owned.has(a.id));
  if (unowned.length === 0) return { kind: 'all_owned' };

  const pick = unowned[Math.floor(Math.random() * unowned.length)];
  await metaStore.acquireArtifact(pick.id);
  return { kind: 'artifact', artifactId: pick.id, name: pick.name };
}

export async function rerollUpgradeChoices(): Promise<boolean> {
  const outcome = await watchRewarded('reroll_upgrades', { levelUpChoiceOpen: true });
  if (outcome !== 'rewarded') return false;
  commandBridge.emit('reroll-upgrades', undefined);
  return true;
}
