import { logAnalyticsEvent } from '$app/services/analyticsService';
import { eventBridge } from '$app/services/gameBridge';
import { metaStore } from '$app/stores/metaStore';
import { db } from '$game/save/dexie';
import type { AchievementRecord, StatisticsRecord } from '$game/save/schema';
import { get } from 'svelte/store';
import {
    getAchievementDefinitions,
    type AchievementConditionType,
    type AchievementDefinition,
} from './achievementDefinitions';

export interface AchievementProgress {
  definition: AchievementDefinition;
  unlocked: boolean;
  unlockedAt: number | null;
  current: number;
  threshold: number;
}

/** Evaluates every achievement against current Statistics and unlocks any newly earned ones. */
export async function evaluateAchievements(): Promise<string[]> {
  const meta = get(metaStore);
  if (!meta) return [];

  const definitions = await getAchievementDefinitions();
  const existing = await db.achievements.toArray();
  const unlockedIds = new Set(existing.map((a) => a.id));
  const newlyUnlocked: string[] = [];
  const now = Date.now();

  for (const def of definitions) {
    if (unlockedIds.has(def.id)) continue;
    const current = statValueForCondition(meta.statistics, def.conditionType);
    if (current >= def.threshold) {
      const record: AchievementRecord = {
        id: def.id,
        unlockedAt: now,
        updatedAt: now,
        localRevision: 0,
      };
      await db.achievements.put(record);
      newlyUnlocked.push(def.id);
    }
  }

  return newlyUnlocked;
}

function statValueForCondition(
  statistics: StatisticsRecord,
  condition: AchievementConditionType,
): number {
  switch (condition) {
    case 'runs_started':
      return statistics.runsStarted;
    case 'runs_lost':
      return statistics.runsLost;
    case 'total_enemies_killed':
      return statistics.totalEnemiesKilled;
    case 'highest_wave':
      return statistics.highestWave;
    case 'bosses_defeated':
      return statistics.bossesDefeated;
    case 'total_credits_earned':
      return statistics.totalCreditsEarned;
  }
}

/** Builds achievement rows for the Achievements page. */
export async function getAchievementProgress(): Promise<AchievementProgress[]> {
  const meta = get(metaStore);
  const [definitions, unlocked] = await Promise.all([
    getAchievementDefinitions(),
    db.achievements.toArray(),
  ]);
  const unlockedMap = new Map(unlocked.map((a) => [a.id, a.unlockedAt]));

  return definitions.map((definition) => {
    const unlockedAt = unlockedMap.get(definition.id) ?? null;
    const current = meta ? statValueForCondition(meta.statistics, definition.conditionType) : 0;
    return {
      definition,
      unlocked: unlockedAt !== null,
      unlockedAt,
      current: Math.min(current, definition.threshold),
      threshold: definition.threshold,
    };
  });
}

/**
 * Wires boss-defeated → Statistics increment + achievement evaluation. Run-started/run-ended
 * persistence stays in `runResultService.ts`; this only handles the extra counters achievements
 * need beyond what that service already writes.
 */
export function initStatsTracker(): void {
  eventBridge.on('boss-defeated', () => {
    void metaStore.recordBossDefeated().then(() => evaluateAchievements());
    logAnalyticsEvent('boss_defeated');
  });
}
