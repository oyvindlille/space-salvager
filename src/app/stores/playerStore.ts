import { writable } from 'svelte/store';
import { db } from '$game/save/dexie';
import { createDefaultPlayerRecord, type PlayerRecord } from '$game/save/schema';

function createPlayerStore() {
  const { subscribe, set } = writable<PlayerRecord | undefined>(undefined);

  /** Loads the singleton player record from Dexie, seeding defaults on first launch. */
  async function load(): Promise<void> {
    const existing = await db.player.get('player');
    const record = existing ?? createDefaultPlayerRecord(Date.now());
    if (!existing) {
      await db.player.put(record);
    }
    set(record);
  }

  return { subscribe, load };
}

/** Reactive view of the persistent player record (Credits, Research, Salvage Tokens, sector progress). */
export const playerStore = createPlayerStore();
