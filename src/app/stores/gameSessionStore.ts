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
}

const initialState: GameSessionState = {
  screen: 'idle',
  lastSummary: null,
  levelUpChoices: null,
  paused: false,
  bossIntro: null,
  offlineReward: null,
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
      })),
    endRun: (summary: RunEndedPayload) =>
      update((s) => ({
        ...s,
        screen: 'summary',
        lastSummary: summary,
        levelUpChoices: null,
        paused: false,
        bossIntro: null,
      })),
    setLevelUpChoices: (choices: UpgradeChoice[] | null) =>
      update((s) => ({ ...s, levelUpChoices: choices })),
    setPaused: (paused: boolean) => update((s) => ({ ...s, paused })),
    setBossIntro: (bossIntro: { name: string } | null) => update((s) => ({ ...s, bossIntro })),
    setOfflineReward: (offlineReward: IdleRewardResult | null) =>
      update((s) => ({ ...s, offlineReward })),
    returnToMenu: () =>
      update((s) => ({
        ...s,
        screen: 'idle',
        lastSummary: null,
        paused: false,
        bossIntro: null,
        levelUpChoices: null,
      })),
  };
}

export const gameSessionStore = createGameSessionStore();
