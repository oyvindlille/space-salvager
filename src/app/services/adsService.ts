export const REWARDED_PLACEMENTS = [
  'extra_life',
  'double_credits',
  'legendary_chest',
  'reroll_upgrades',
  'double_offline_reward',
] as const;

export type RewardedPlacementId = (typeof REWARDED_PLACEMENTS)[number];

export type RewardedAdOutcome = 'rewarded' | 'skipped' | 'error';

export interface AdsContext {
  adsRemoved: boolean;
  inGameplay: boolean;
  runStartingSoon: boolean;
  /** Post-run summary visible — required for double_credits / legendary_chest. */
  onRunSummary?: boolean;
  /** Level-up choice dialog open — required for reroll_upgrades. */
  levelUpChoiceOpen?: boolean;
  /** Offline reward dialog open — required for double_offline_reward. */
  offlineRewardOpen?: boolean;
  /** Death-offer overlay open — required for extra_life. */
  extraLifeOfferOpen?: boolean;
}

export interface AdsService {
  showRewarded(placementId: RewardedPlacementId): Promise<RewardedAdOutcome>;
  showInterstitial(ctx: Pick<AdsContext, 'inGameplay' | 'runStartingSoon'>): Promise<boolean>;
  canOfferRewarded(placementId: RewardedPlacementId, ctx: AdsContext): boolean;
}

function placementAllowed(placementId: RewardedPlacementId, ctx: AdsContext): boolean {
  switch (placementId) {
    case 'extra_life':
      return !!ctx.extraLifeOfferOpen;
    case 'double_credits':
    case 'legendary_chest':
      return !!ctx.onRunSummary;
    case 'reroll_upgrades':
      return !!ctx.levelUpChoiceOpen;
    case 'double_offline_reward':
      return !!ctx.offlineRewardOpen;
    default:
      return false;
  }
}

export function canOfferRewarded(placementId: RewardedPlacementId, ctx: AdsContext): boolean {
  return placementAllowed(placementId, ctx);
}

/** Dev/web mock — simulates a short ad delay; Capacitor AdMob replaces this in native builds. */
export function createMockAdsService(options?: {
  rewardedOutcome?: RewardedAdOutcome;
  interstitialShown?: boolean;
}): AdsService {
  const rewardedOutcome = options?.rewardedOutcome ?? 'rewarded';
  const interstitialShown = options?.interstitialShown ?? true;
  let lastInterstitialAtMs: number | null = null;

  return {
    canOfferRewarded,

    async showRewarded(placementId) {
      void placementId;
      await delay(300);
      return rewardedOutcome;
    },

    async showInterstitial(ctx) {
      const { canShowInterstitial } = await import('./adFrequencyGuard');
      const nowMs = Date.now();
      if (
        !canShowInterstitial({
          nowMs,
          lastInterstitialAtMs,
          inGameplay: ctx.inGameplay,
          runStartingSoon: ctx.runStartingSoon,
        })
      ) {
        return false;
      }
      await delay(200);
      if (interstitialShown) {
        lastInterstitialAtMs = nowMs;
      }
      return interstitialShown;
    },
  };
}

/** Resolves immediately as rewarded when Remove Ads is owned — per spec, no real ad is shown. */
export function createAdsRemovedBypass(base: AdsService): AdsService {
  return {
    canOfferRewarded: base.canOfferRewarded,

    async showRewarded() {
      return 'rewarded';
    },

    async showInterstitial() {
      return false;
    },
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let activeService: AdsService = createMockAdsService();

/** Singleton used by UI — swap implementation when Capacitor AdMob lands. */
export function getAdsService(): AdsService {
  return activeService;
}

export function setAdsService(service: AdsService): void {
  activeService = service;
}

/** Call after settings load — wraps the active backend when `adsRemoved` is true. */
export function configureAdsService(adsRemoved: boolean): void {
  const base = createMockAdsService();
  activeService = adsRemoved ? createAdsRemovedBypass(base) : base;
}
