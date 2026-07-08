import { describe, expect, it } from 'vitest';
import { canOfferRewarded } from './adsService';

const baseCtx = {
  adsRemoved: false,
  inGameplay: false,
  runStartingSoon: false,
};

describe('canOfferRewarded', () => {
  it('allows double_offline_reward only when offline dialog is open', () => {
    expect(canOfferRewarded('double_offline_reward', baseCtx)).toBe(false);
    expect(canOfferRewarded('double_offline_reward', { ...baseCtx, offlineRewardOpen: true })).toBe(
      true,
    );
  });

  it('allows extra_life only when death-offer overlay is open', () => {
    expect(canOfferRewarded('extra_life', baseCtx)).toBe(false);
    expect(canOfferRewarded('extra_life', { ...baseCtx, extraLifeOfferOpen: true })).toBe(true);
  });

  it('allows double_credits only on run summary', () => {
    expect(canOfferRewarded('double_credits', baseCtx)).toBe(false);
    expect(canOfferRewarded('double_credits', { ...baseCtx, onRunSummary: true })).toBe(true);
  });
});
