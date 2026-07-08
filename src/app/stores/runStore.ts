import { eventBridge } from '$app/services/gameBridge';
import { writable } from 'svelte/store';

export interface RunState {
  active: boolean;
  hp: number;
  maxHp: number;
  shield: number;
  maxShield: number;
  xp: number;
  xpToNext: number;
  level: number;
  elapsedMs: number;
  wave: number;
}

const initialState: RunState = {
  active: false,
  hp: 0,
  maxHp: 0,
  shield: 0,
  maxShield: 0,
  xp: 0,
  xpToNext: 0,
  level: 1,
  elapsedMs: 0,
  wave: 1,
};

function createRunStore() {
  const { subscribe, set, update } = writable<RunState>(initialState);

  eventBridge.on('game-ready', () => set({ ...initialState }));
  eventBridge.on('hud-tick', (payload) =>
    update((state) => ({ ...state, ...payload, active: true })),
  );
  eventBridge.on('run-ended', () => update((state) => ({ ...state, active: false })));

  return { subscribe };
}

/** Reactive in-run state (HP/XP/level), driven entirely by `gameBridge` events — the HUD's data source. */
export const runStore = createRunStore();
