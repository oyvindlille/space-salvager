import type { PlayerStatKey } from '$game/systems/stats';

type Listener<T> = (payload: T) => void;

/** Typed event bus — the only channel between the Svelte app and Phaser game. */
export class GameBridge<Events extends object> {
  private readonly listeners = new Map<keyof Events, Set<Listener<unknown>>>();

  emit<K extends keyof Events>(event: K, payload: Events[K]): void {
    this.listeners.get(event)?.forEach((listener) => listener(payload));
  }

  on<K extends keyof Events>(event: K, listener: Listener<Events[K]>): () => void {
    const set = this.listeners.get(event) ?? new Set();
    set.add(listener as Listener<unknown>);
    this.listeners.set(event, set);
    return () => set.delete(listener as Listener<unknown>);
  }
}

export interface UpgradeChoice {
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
}

export interface RunEndedPayload {
  durationMs: number;
  waveReached: number;
  kills: number;
  damageDone: number;
  creditsEarned: number;
}

export interface StatModifierPayload {
  stat: PlayerStatKey;
  modifierType: 'flat' | 'percent';
  amount: number;
}

export interface BridgeCommands {
  'start-run': {
    loadoutWeaponId?: string;
    artifactIds?: string[];
    /** Permanent Hangar/Research stat bonuses resolved by `MetaProgressionService` — applied to the
     * Stats model at run start exactly like artifact effects (see `applyStatModifierEffects`). */
    metaStatModifiers?: StatModifierPayload[];
    /** Owned Drone Bay drones (`DroneConfig.weaponId`s) — mounted as permanent companion weapons,
     * same mechanism as the `gain_drone` upgrade's companion mount. */
    droneWeaponIds?: string[];
    /** Equipped cosmetic skin id — visual tint only, no stat coupling. */
    skinId?: string;
  };
  pause: undefined;
  resume: undefined;
  'quit-to-menu': undefined;
  'select-upgrade': { upgradeId: string };
  'reroll-upgrades': undefined;
  'extra-life': undefined;
  'decline-extra-life': undefined;
}

export interface BridgeEvents {
  'game-ready': undefined;
  'hud-tick': {
    hp: number;
    maxHp: number;
    shield: number;
    maxShield: number;
    xp: number;
    xpToNext: number;
    level: number;
    elapsedMs: number;
    wave: number;
  };
  'level-up': { choices: UpgradeChoice[] };
  'run-ended': RunEndedPayload;
  /** Fired once per run when `WaveConfig.bossTrigger` advances into the boss wave — a stub for a
   * future intro/telegraph UI (Phase 5); today nothing subscribes to it in the Svelte shell. */
  'boss-spawned': { name: string; health: number };
  'boss-defeated': { name: string };
  /** Player HP hit zero — Svelte may offer a one-time Extra Life rewarded placement before the run ends. */
  'extra-life-offered': undefined;
}

export const commandBridge = new GameBridge<BridgeCommands>();
export const eventBridge = new GameBridge<BridgeEvents>();
