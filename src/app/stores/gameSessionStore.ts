import type { RunEndedPayload, UpgradeChoice } from '$app/services/gameBridge';
import type { IdleRewardResult } from '$game/economy/idleRewards';
import { writable } from 'svelte/store';

export type GameScreen = 'idle' | 'run' | 'summary';

export interface GameSessionState {
  screen: GameScreen;
  lastSummary: RunEndedPayload | null;
  levelUpChoices: UpgradeChoice[] | null;
  paused: boolean;
  bossIntro: { name: string } | null;
  offlineReward: IdleRewardResult | null;
  extraLifeOffer: boolean;
}

const initialState: GameSessionState = {
  screen: 'idle',
  lastSummary: null,
  levelUpChoices: null,
  paused: false,
  bossIntro: null,
  offlineReward: null,
  extraLifeOffer: false,
};

function createGameSessionStore() {
  const { subscribe, update, set } = writable<GameSessionState>(initialState);

  return {
    subscribe,
    reset: () => set(initialState),
    startRun: () =>
      update((s) => ({
        ...s,
        screen: 'run',
        lastSummary: null,
        paused: false,
        bossIntro: null,
        levelUpChoices: null,
        extraLifeOffer: false,
      })),
    endRun: (summary: RunEndedPayload) =>
      update((s) => ({
        ...s,
        screen: 'summary',
        lastSummary: summary,
        levelUpChoices: null,
        paused: false,
        bossIntro: null,
        extraLifeOffer: false,
      })),
    setLevelUpChoices: (choices: UpgradeChoice[] | null) =>
      update((s) => ({ ...s, levelUpChoices: choices })),
    setPaused: (paused: boolean) => update((s) => ({ ...s, paused })),
    setBossIntro: (bossIntro: { name: string } | null) => update((s) => ({ ...s, bossIntro })),
    setOfflineReward: (offlineReward: IdleRewardResult | null) =>
      update((s) => ({ ...s, offlineReward })),
    setExtraLifeOffer: (extraLifeOffer: boolean) => update((s) => ({ ...s, extraLifeOffer })),
    returnToMenu: () =>
      update((s) => ({
        ...s,
        screen: 'idle',
        lastSummary: null,
        paused: false,
        bossIntro: null,
        levelUpChoices: null,
        extraLifeOffer: false,
      })),
  };
}

export const gameSessionStore = createGameSessionStore();
