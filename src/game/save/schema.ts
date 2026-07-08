import { z } from 'zod';

/** Bumped whenever any record shape below changes; drives `save/migrations`. */
export const SAVE_VERSION = 2;

/** Every persisted record carries these so cloud sync (Phase 7) can detect conflicts without a migration. */
const syncFields = {
  updatedAt: z.number(),
  localRevision: z.number().int().nonnegative(),
};

export const playerRecordSchema = z.object({
  id: z.literal('player'),
  credits: z.number().nonnegative(),
  research: z.number().nonnegative(),
  salvageTokens: z.number().nonnegative(),
  sectorReached: z.number().int().nonnegative(),
  unlockedSectors: z.array(z.number().int().nonnegative()),
  /** Wall-clock timestamp of the last time the app was foregrounded/loaded — the idle/offline
   * reward system (Phase 4) computes `idleElapsed = now - lastSeenAt` from this on boot. */
  lastSeenAt: z.number(),
  /** Purchased Hangar node levels, keyed by `HangarNodeConfig.id`. Absent/0 = not purchased. */
  hangarLevels: z.record(z.string(), z.number().int().nonnegative()),
  /** Unlocked Research node ids (`ResearchNodeConfig.id`) — presence means unlocked. */
  researchUnlockedIds: z.array(z.string()),
  /** Hired/promoted Crew levels, keyed by `CrewConfig.id`. */
  crewLevels: z.record(z.string(), z.number().int().nonnegative()),
  /** Artifact Vault capacity-upgrade level (`ArtifactVaultConfig`); capacity = base + level * perLevel. */
  artifactVaultLevel: z.number().int().nonnegative(),
  ...syncFields,
});
export type PlayerRecord = z.infer<typeof playerRecordSchema>;

export const runHistoryRecordSchema = z.object({
  id: z.string(),
  startedAt: z.number(),
  durationMs: z.number().nonnegative(),
  waveReached: z.number().int().nonnegative(),
  sector: z.number().int().nonnegative(),
  kills: z.number().int().nonnegative(),
  creditsEarned: z.number().nonnegative(),
  result: z.enum(['won', 'lost']),
  ...syncFields,
});
export type RunHistoryRecord = z.infer<typeof runHistoryRecordSchema>;

export const inventoryRecordSchema = z.object({
  id: z.literal('inventory'),
  ownedWeaponIds: z.array(z.string()),
  ownedDroneIds: z.array(z.string()),
  ownedSkinIds: z.array(z.string()),
  equippedWeaponIds: z.array(z.string()),
  equippedArtifactIds: z.array(z.string()),
  equippedSkinIds: z.array(z.string()),
  ...syncFields,
});
export type InventoryRecord = z.infer<typeof inventoryRecordSchema>;

/** One row per owned artifact (config id doubles as the record id — artifacts aren't stackable). */
export const artifactRecordSchema = z.object({
  id: z.string(),
  acquiredAt: z.number(),
  ...syncFields,
});
export type ArtifactRecord = z.infer<typeof artifactRecordSchema>;

export const settingsRecordSchema = z.object({
  id: z.literal('settings'),
  musicVolume: z.number().min(0).max(1),
  effectsVolume: z.number().min(0).max(1),
  uiVolume: z.number().min(0).max(1),
  controlSensitivity: z.number().min(0).max(1),
  colorblindMode: z.boolean(),
  reducedFlash: z.boolean(),
  reducedShake: z.boolean(),
  adsRemoved: z.boolean(),
  /** Stub premium flag (real IAP entitlement lands in Phase 6) — extends the offline-reward cap
   * from 8h to 24h per `spec.md`'s Idle Mechanics section. */
  hasPremium: z.boolean(),
  ...syncFields,
});
export type SettingsRecord = z.infer<typeof settingsRecordSchema>;

/** One row per unlocked achievement (config id doubles as the record id). */
export const achievementRecordSchema = z.object({
  id: z.string(),
  unlockedAt: z.number(),
  ...syncFields,
});
export type AchievementRecord = z.infer<typeof achievementRecordSchema>;

export const statisticsRecordSchema = z.object({
  id: z.literal('statistics'),
  runsStarted: z.number().int().nonnegative(),
  runsWon: z.number().int().nonnegative(),
  runsLost: z.number().int().nonnegative(),
  highestWave: z.number().int().nonnegative(),
  highestSector: z.number().int().nonnegative(),
  totalEnemiesKilled: z.number().int().nonnegative(),
  totalCreditsEarned: z.number().nonnegative(),
  totalDamageDone: z.number().nonnegative(),
  adsWatched: z.number().int().nonnegative(),
  purchases: z.number().int().nonnegative(),
  bossesDefeated: z.number().int().nonnegative(),
  playTimeMs: z.number().nonnegative(),
  ...syncFields,
});
export type StatisticsRecord = z.infer<typeof statisticsRecordSchema>;

export function createDefaultPlayerRecord(now: number): PlayerRecord {
  return {
    id: 'player',
    credits: 0,
    research: 0,
    salvageTokens: 0,
    sectorReached: 1,
    unlockedSectors: [1],
    lastSeenAt: now,
    hangarLevels: {},
    researchUnlockedIds: [],
    crewLevels: {},
    artifactVaultLevel: 0,
    updatedAt: now,
    localRevision: 0,
  };
}

export function createDefaultInventoryRecord(now: number): InventoryRecord {
  return {
    id: 'inventory',
    ownedWeaponIds: [],
    ownedDroneIds: [],
    ownedSkinIds: ['skin_default'],
    equippedWeaponIds: [],
    // Phase 4 meta progression (an Artifact Vault to actually choose equips) doesn't exist yet —
    // per plan.md's Phase 3 stopgap, seed every starter artifact as owned+equipped by default so a
    // fresh save still gets to exercise `ArtifactSystem` end-to-end.
    equippedArtifactIds: ['broken_ai_core', 'quantum_battery'],
    equippedSkinIds: ['skin_default'],
    updatedAt: now,
    localRevision: 0,
  };
}

export function createDefaultSettingsRecord(now: number): SettingsRecord {
  return {
    id: 'settings',
    musicVolume: 1,
    effectsVolume: 1,
    uiVolume: 1,
    controlSensitivity: 0.5,
    colorblindMode: false,
    reducedFlash: false,
    reducedShake: false,
    adsRemoved: false,
    hasPremium: false,
    updatedAt: now,
    localRevision: 0,
  };
}

export function createDefaultStatisticsRecord(now: number): StatisticsRecord {
  return {
    id: 'statistics',
    runsStarted: 0,
    runsWon: 0,
    runsLost: 0,
    highestWave: 0,
    highestSector: 0,
    totalEnemiesKilled: 0,
    totalCreditsEarned: 0,
    totalDamageDone: 0,
    adsWatched: 0,
    purchases: 0,
    bossesDefeated: 0,
    playTimeMs: 0,
    updatedAt: now,
    localRevision: 0,
  };
}
