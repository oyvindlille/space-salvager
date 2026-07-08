import { describe, expect, it } from 'vitest';
import {
  canShowInterstitial,
  INTERSTITIAL_MIN_INTERVAL_MS,
} from './adFrequencyGuard';

describe('canShowInterstitial', () => {
  const base = {
    nowMs: 1_000_000,
    lastInterstitialAtMs: null as number | null,
    inGameplay: false,
    runStartingSoon: false,
  };

  it('blocks during gameplay', () => {
    expect(canShowInterstitial({ ...base, inGameplay: true })).toBe(false);
  });

  it('blocks immediately before a run starts', () => {
    expect(canShowInterstitial({ ...base, runStartingSoon: true })).toBe(false);
  });

  it('allows first interstitial when idle and not pre-run', () => {
    expect(canShowInterstitial(base)).toBe(true);
  });

  it('enforces the 15-minute cooldown', () => {
    const last = base.nowMs - INTERSTITIAL_MIN_INTERVAL_MS + 1;
    expect(canShowInterstitial({ ...base, lastInterstitialAtMs: last })).toBe(false);
    expect(
      canShowInterstitial({
        ...base,
        lastInterstitialAtMs: base.nowMs - INTERSTITIAL_MIN_INTERVAL_MS,
      }),
    ).toBe(true);
  });
});
