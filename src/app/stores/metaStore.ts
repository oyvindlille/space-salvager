import { writable } from 'svelte/store';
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

function createMetaStore() {
  const { subscribe, set } = writable<MetaState | undefined>(undefined);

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

  return { subscribe, load };
}

/** Reactive view of owned-items (Inventory) and lifetime Statistics — the Base/Stats UI's data source. */
export const metaStore = createMetaStore();
