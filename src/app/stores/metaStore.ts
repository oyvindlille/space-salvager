import { writable, get } from 'svelte/store';
import { db } from '$game/save/dexie';
import {
  createDefaultInventoryRecord,
  createDefaultStatisticsRecord,
  type InventoryRecord,
  type StatisticsRecord,
} from '$game/save/schema';

export interface MetaState {
  inventory: InventoryRecord;
  statistics: StatisticsRecord;
}

export interface RunResultInput {
  waveReached: number;
  kills: number;
  damageDone: number;
  creditsEarned: number;
  durationMs: number;
}

function createMetaStore() {
  const store = writable<MetaState | undefined>(undefined);
  const { subscribe, set } = store;

  /** Loads owned-items and lifetime-stats records from Dexie, seeding defaults on first launch. */
  async function load(): Promise<void> {
    const now = Date.now();
    const [existingInventory, existingStatistics] = await Promise.all([
      db.inventory.get('inventory'),
      db.statistics.get('statistics'),
    ]);

    const inventory = existingInventory ?? createDefaultInventoryRecord(now);
    const statistics = existingStatistics ?? createDefaultStatisticsRecord(now);

    await Promise.all([
      existingInventory ? Promise.resolve() : db.inventory.put(inventory),
      existingStatistics ? Promise.resolve() : db.statistics.put(statistics),
    ]);

    set({ inventory, statistics });
  }

  /** Increments Statistics for a run-started event. */
  async function recordRunStarted(): Promise<void> {
    const current = get(store);
    if (!current) return;
    const statistics: StatisticsRecord = {
      ...current.statistics,
      runsStarted: current.statistics.runsStarted + 1,
      updatedAt: Date.now(),
      localRevision: current.statistics.localRevision + 1,
    };
    await db.statistics.put(statistics);
    set({ ...current, statistics });
  }

  /** Folds a completed run's results into lifetime Statistics. */
  async function recordRunResult(input: RunResultInput): Promise<void> {
    const current = get(store);
    if (!current) return;
    const s = current.statistics;
    const statistics: StatisticsRecord = {
      ...s,
      runsLost: s.runsLost + 1,
      highestWave: Math.max(s.highestWave, input.waveReached),
      totalEnemiesKilled: s.totalEnemiesKilled + input.kills,
      totalCreditsEarned: s.totalCreditsEarned + input.creditsEarned,
      totalDamageDone: s.totalDamageDone + input.damageDone,
      playTimeMs: s.playTimeMs + input.durationMs,
      updatedAt: Date.now(),
      localRevision: s.localRevision + 1,
    };
    await db.statistics.put(statistics);
    set({ ...current, statistics });
  }

  return { subscribe, load, recordRunStarted, recordRunResult };
}

/** Reactive view of owned-items (Inventory) and lifetime Statistics — the Base/Stats UI's data source. */
export const metaStore = createMetaStore();
