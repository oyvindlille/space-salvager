import { writable } from 'svelte/store';
import { eventBridge } from '$app/services/gameBridge';

export interface RunState {
  active: boolean;
  hp: number;
  maxHp: number;
  xp: number;
  xpToNext: number;
  level: number;
}

const initialState: RunState = { active: false, hp: 0, maxHp: 0, xp: 0, xpToNext: 0, level: 1 };

function createRunStore() {
  const { subscribe, set, update } = writable<RunState>(initialState);

  eventBridge.on('game-ready', () => set({ ...initialState, active: true }));
  eventBridge.on('hud-tick', (payload) => update((state) => ({ ...state, ...payload })));
  eventBridge.on('run-ended', () => update((state) => ({ ...state, active: false })));

  return { subscribe };
}

/** Reactive in-run state (HP/XP/level), driven entirely by `gameBridge` events — the HUD's data source. */
export const runStore = createRunStore();
