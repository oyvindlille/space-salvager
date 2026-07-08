import { writable, get } from 'svelte/store';
import { db } from '$game/save/dexie';
import { createDefaultPlayerRecord, type PlayerRecord } from '$game/save/schema';

function createPlayerStore() {
  const store = writable<PlayerRecord | undefined>(undefined);
  const { subscribe, set } = store;

  /** Loads the singleton player record from Dexie, seeding defaults on first launch. */
  async function load(): Promise<void> {
    const existing = await db.player.get('player');
    const record = existing ?? createDefaultPlayerRecord(Date.now());
    if (!existing) {
      await db.player.put(record);
    }
    set(record);
  }

  /** Adds earned Credits (e.g. from a completed run) and persists immediately. */
  async function addCredits(amount: number): Promise<void> {
    const current = get(store);
    if (!current) return;
    const updated: PlayerRecord = {
      ...current,
      credits: current.credits + amount,
      updatedAt: Date.now(),
      localRevision: current.localRevision + 1,
    };
    await db.player.put(updated);
    set(updated);
  }

  return { subscribe, load, addCredits };
}

/** Reactive view of the persistent player record (Credits, Research, Salvage Tokens, sector progress). */
export const playerStore = createPlayerStore();
