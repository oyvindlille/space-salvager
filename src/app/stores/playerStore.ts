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
    await update((current) => ({ credits: current.credits + amount }));
  }

  /** Generic patch-and-persist helper every Phase 4 meta-progression mutation (Hangar levels,
   * Research unlocks, Crew levels, Artifact Vault level, sector/prestige state) goes through, so
   * `updatedAt`/`localRevision` bookkeeping only lives in one place. */
  async function update(
    patch: (current: PlayerRecord) => Partial<PlayerRecord>,
  ): Promise<PlayerRecord | undefined> {
    const current = get(store);
    if (!current) return undefined;
    const updated: PlayerRecord = {
      ...current,
      ...patch(current),
      updatedAt: Date.now(),
      localRevision: current.localRevision + 1,
    };
    await db.player.put(updated);
    set(updated);
    return updated;
  }

  /** Spends Credits if affordable; returns whether the spend succeeded. */
  async function spendCredits(amount: number): Promise<boolean> {
    const current = get(store);
    if (!current || current.credits < amount) return false;
    await update((c) => ({ credits: c.credits - amount }));
    return true;
  }

  /** Spends Research if affordable; returns whether the spend succeeded. */
  async function spendResearch(amount: number): Promise<boolean> {
    const current = get(store);
    if (!current || current.research < amount) return false;
    await update((c) => ({ research: c.research - amount }));
    return true;
  }

  async function addResearch(amount: number): Promise<void> {
    await update((c) => ({ research: c.research + amount }));
  }

  async function addSalvageTokens(amount: number): Promise<void> {
    await update((c) => ({ salvageTokens: c.salvageTokens + amount }));
  }

  /** Reloads from Dexie after a cloud-save apply without bumping revision bookkeeping. */
  async function reload(): Promise<void> {
    const existing = await db.player.get('player');
    if (existing) set(existing);
  }

  return {
    subscribe,
    load,
    reload,
    addCredits,
    update,
    spendCredits,
    spendResearch,
    addResearch,
    addSalvageTokens,
  };
}

/** Reactive view of the persistent player record (Credits, Research, Salvage Tokens, sector progress). */
export const playerStore = createPlayerStore();
