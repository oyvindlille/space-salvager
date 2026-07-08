import { playerStore } from '$app/stores/playerStore';
import { db } from '$game/save/dexie';
import {
    createDefaultInventoryRecord,
    createDefaultStatisticsRecord,
    type ArtifactRecord,
    type InventoryRecord,
    type StatisticsRecord,
} from '$game/save/schema';
import { get, writable } from 'svelte/store';

/** Starter-owned artifacts seeded into `db.artifacts` on first launch — mirrors the artifact ids
 * `createDefaultInventoryRecord` already auto-equips, so a fresh save has real ownership rows
 * backing those equips rather than just an equipped-ids list with nothing owning them. */
const STARTER_ARTIFACT_IDS = ['broken_ai_core', 'quantum_battery'];

export interface MetaState {
  inventory: InventoryRecord;
  statistics: StatisticsRecord;
  ownedArtifactIds: string[];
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
    const [existingInventory, existingStatistics, existingArtifacts] = await Promise.all([
      db.inventory.get('inventory'),
      db.statistics.get('statistics'),
      db.artifacts.toArray(),
    ]);

    const inventory: InventoryRecord = {
      ...(existingInventory ?? createDefaultInventoryRecord(now)),
      equippedSkinIds: existingInventory?.equippedSkinIds ?? ['skin_default'],
    };
    const statistics = existingStatistics ?? createDefaultStatisticsRecord(now);
    const artifacts: ArtifactRecord[] = existingInventory
      ? existingArtifacts
      : STARTER_ARTIFACT_IDS.map((id) => ({
          id,
          acquiredAt: now,
          updatedAt: now,
          localRevision: 0,
        }));

    await Promise.all([
      existingInventory ? Promise.resolve() : db.inventory.put(inventory),
      existingStatistics ? Promise.resolve() : db.statistics.put(statistics),
      existingInventory ? Promise.resolve() : db.artifacts.bulkPut(artifacts),
    ]);

    set({ inventory, statistics, ownedArtifactIds: artifacts.map((a) => a.id) });
  }

  /** Generic patch-and-persist helper for the Inventory record (owned/equipped weapons, drones,
   * skins, artifacts) that every Phase 4 meta-progression purchase/equip flow goes through. */
  async function updateInventory(patch: Partial<InventoryRecord>): Promise<void> {
    const current = get(store);
    if (!current) return;
    const inventory: InventoryRecord = {
      ...current.inventory,
      ...patch,
      updatedAt: Date.now(),
      localRevision: current.inventory.localRevision + 1,
    };
    await db.inventory.put(inventory);
    set({ ...current, inventory });
  }

  /** Records a newly-acquired artifact as an owned `ArtifactRecord` row. */
  async function acquireArtifact(id: string): Promise<void> {
    const current = get(store);
    if (!current || current.ownedArtifactIds.includes(id)) return;
    const now = Date.now();
    const record: ArtifactRecord = { id, acquiredAt: now, updatedAt: now, localRevision: 0 };
    await db.artifacts.put(record);
    set({ ...current, ownedArtifactIds: [...current.ownedArtifactIds, id] });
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

  /** Increments the bosses-defeated lifetime counter. */
  async function recordBossDefeated(): Promise<void> {
    const current = get(store);
    if (!current) return;
    const statistics: StatisticsRecord = {
      ...current.statistics,
      bossesDefeated: current.statistics.bossesDefeated + 1,
      updatedAt: Date.now(),
      localRevision: current.statistics.localRevision + 1,
    };
    await db.statistics.put(statistics);
    set({ ...current, statistics });
  }

  /** Increments rewarded-ad and IAP counters for the Statistics dashboard. */
  async function recordAdWatched(): Promise<void> {
    const current = get(store);
    if (!current) return;
    const statistics: StatisticsRecord = {
      ...current.statistics,
      adsWatched: current.statistics.adsWatched + 1,
      updatedAt: Date.now(),
      localRevision: current.statistics.localRevision + 1,
    };
    await db.statistics.put(statistics);
    set({ ...current, statistics });
  }

  async function recordPurchase(): Promise<void> {
    const current = get(store);
    if (!current) return;
    const statistics: StatisticsRecord = {
      ...current.statistics,
      purchases: current.statistics.purchases + 1,
      updatedAt: Date.now(),
      localRevision: current.statistics.localRevision + 1,
    };
    await db.statistics.put(statistics);
    set({ ...current, statistics });
  }

  /** Grants bonus Credits after a rewarded placement and folds them into lifetime Statistics. */
  async function recordBonusCredits(amount: number): Promise<void> {
    const current = get(store);
    if (!current) return;
    await playerStore.addCredits(amount);
    const statistics: StatisticsRecord = {
      ...current.statistics,
      totalCreditsEarned: current.statistics.totalCreditsEarned + amount,
      updatedAt: Date.now(),
      localRevision: current.statistics.localRevision + 1,
    };
    await db.statistics.put(statistics);
    set({ ...current, statistics });
  }

  async function reload(): Promise<void> {
    const [inventory, statistics, artifacts] = await Promise.all([
      db.inventory.get('inventory'),
      db.statistics.get('statistics'),
      db.artifacts.toArray(),
    ]);
    if (!inventory || !statistics) return;
    set({ inventory, statistics, ownedArtifactIds: artifacts.map((a) => a.id) });
  }

  return {
    subscribe,
    load,
    reload,
    recordRunStarted,
    recordRunResult,
    recordBossDefeated,
    recordAdWatched,
    recordPurchase,
    recordBonusCredits,
    updateInventory,
    acquireArtifact,
  };
}

/** Reactive view of owned-items (Inventory) and lifetime Statistics — the Base/Stats UI's data source. */
export const metaStore = createMetaStore();
