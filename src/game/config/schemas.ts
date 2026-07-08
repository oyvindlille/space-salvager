import { z } from 'zod';
import { PLAYER_STAT_KEYS } from '$game/systems/stats';

// Minimal starter schemas for Phase 0/1. Extended per-domain as content lands (Phase 2+).

const playerStatKeySchema = z.enum(PLAYER_STAT_KEYS);

/** Shared modifier shape for anything that adjusts the Stats model (artifacts, upgrades, research). */
const statModifierSchema = z.object({
  stat: playerStatKeySchema,
  modifierType: z.enum(['flat', 'percent']),
  amount: z.number(),
});

/** A non-stat effect (e.g. "projectiles bounce", "gain drone") resolved by name in Phase 3 systems. */
const specialEffectSchema = z.object({
  effectId: z.string(),
  amount: z.number().optional(),
});

const effectSchema = z.union([
  z.object({ kind: z.literal('statModifier') }).merge(statModifierSchema),
  z.object({ kind: z.literal('special') }).merge(specialEffectSchema),
]);

/** Behavior dispatch key — one `WeaponBehavior` implementation per type, shared across all weapons of that type. */
export const WEAPON_TYPES = [
  'projectile',
  'beam',
  'chain',
  'drone',
  'missile',
  'flamethrower',
  'gravity',
  'orbital',
  'swarm',
] as const;
export type WeaponType = (typeof WEAPON_TYPES)[number];

const weaponBaseSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  name: z.string(),
  damage: z.number().positive(),
  cooldownMs: z.number().positive(),
});

export const weaponConfigSchema = z.discriminatedUnion('type', [
  weaponBaseSchema.extend({
    type: z.literal('projectile'),
    projectileSpeed: z.number().positive(),
    projectileCount: z.number().int().positive(),
    pierceCount: z.number().int().nonnegative().default(0),
  }),
  weaponBaseSchema.extend({
    type: z.literal('beam'),
    rangePx: z.number().positive(),
    beamWidthPx: z.number().positive(),
  }),
  weaponBaseSchema.extend({
    type: z.literal('chain'),
    rangePx: z.number().positive(),
    chainCount: z.number().int().positive(),
    chainRangePx: z.number().positive(),
    damageFalloffPct: z.number().min(0).max(1),
  }),
  weaponBaseSchema.extend({
    type: z.literal('drone'),
    droneCount: z.number().int().positive(),
    orbitRadiusPx: z.number().positive(),
    orbitSpeedRadPerSec: z.number(),
    projectileSpeed: z.number().positive(),
  }),
  weaponBaseSchema.extend({
    type: z.literal('missile'),
    projectileSpeed: z.number().positive(),
    turnRateRadPerSec: z.number().positive(),
    splashRadiusPx: z.number().nonnegative(),
  }),
  weaponBaseSchema.extend({
    type: z.literal('flamethrower'),
    coneRangePx: z.number().positive(),
    coneAngleDeg: z.number().positive(),
    burnDamagePerTick: z.number().nonnegative(),
    burnTickMs: z.number().positive(),
    burnDurationMs: z.number().positive(),
  }),
  weaponBaseSchema.extend({
    type: z.literal('gravity'),
    radiusPx: z.number().positive(),
    pullStrength: z.number().nonnegative(),
  }),
  weaponBaseSchema.extend({
    type: z.literal('orbital'),
    orbitRadiusPx: z.number().positive(),
    orbitSpeedRadPerSec: z.number(),
    beamWidthPx: z.number().positive(),
  }),
  weaponBaseSchema.extend({
    type: z.literal('swarm'),
    droneCount: z.number().int().positive(),
    orbitRadiusPx: z.number().positive(),
    orbitSpeedRadPerSec: z.number(),
  }),
]);
export type WeaponConfig = z.infer<typeof weaponConfigSchema>;

export const enemyConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  name: z.string(),
  health: z.number().positive(),
  moveSpeed: z.number().positive(),
  contactDamage: z.number().nonnegative(),
  xpReward: z.number().positive(),
});
export type EnemyConfig = z.infer<typeof enemyConfigSchema>;

const bossPhaseSchema = z.object({
  id: z.string(),
  hpThreshold: z.number().min(0).max(1),
  patterns: z.array(z.string()).min(1),
});

export const bossConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  name: z.string(),
  health: z.number().positive(),
  contactDamage: z.number().nonnegative(),
  phases: z.array(bossPhaseSchema).min(1),
});
export type BossConfig = z.infer<typeof bossConfigSchema>;

export const artifactConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  name: z.string(),
  description: z.string(),
  effects: z.array(effectSchema).min(1),
});
export type ArtifactConfig = z.infer<typeof artifactConfigSchema>;

export const upgradeConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  name: z.string(),
  description: z.string(),
  rarity: z.enum(['common', 'rare', 'epic', 'legendary']),
  effects: z.array(effectSchema).min(1),
});
export type UpgradeConfig = z.infer<typeof upgradeConfigSchema>;

const enemyMixEntrySchema = z.object({
  enemyId: z.string(),
  weight: z.number().positive(),
});

export const waveConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  durationMs: z.number().positive(),
  spawnIntervalMs: z.number().positive(),
  enemyMix: z.array(enemyMixEntrySchema).min(1),
  eliteChance: z.number().min(0).max(1),
  bossTrigger: z.boolean(),
  difficultyMultiplier: z.number().positive(),
});
export type WaveConfig = z.infer<typeof waveConfigSchema>;

export const difficultyScalingConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  perMinute: z.object({
    enemyHealthPct: z.number(),
    enemyDamagePct: z.number(),
    spawnCountPct: z.number(),
    eliteChancePct: z.number(),
    bossHealthPct: z.number(),
  }),
});
export type DifficultyScalingConfig = z.infer<typeof difficultyScalingConfigSchema>;

export const economyConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  creditsBase: z.number().nonnegative(),
  creditsPerSecondSurvived: z.number().nonnegative(),
  creditsPerKill: z.number().nonnegative(),
  creditsPerWaveCleared: z.number().nonnegative(),
});
export type EconomyConfig = z.infer<typeof economyConfigSchema>;

export const researchNodeConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  branch: z.enum([
    'damage',
    'defense',
    'economy',
    'utility',
    'luck',
    'xp',
    'movement',
    'critical',
    'drones',
    'lasers',
    'missiles',
    'exploration',
  ]),
  name: z.string(),
  cost: z.number().positive(),
  prerequisiteIds: z.array(z.string()),
  effect: statModifierSchema,
});
export type ResearchNodeConfig = z.infer<typeof researchNodeConfigSchema>;

export const sectorConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  name: z.string(),
  order: z.number().int().positive(),
  unlockRequiresSectorId: z.string().nullable(),
  enemyIds: z.array(z.string()).min(1),
  bossId: z.string(),
});
export type SectorConfig = z.infer<typeof sectorConfigSchema>;

export const configSchemas = {
  weapon: weaponConfigSchema,
  enemy: enemyConfigSchema,
  boss: bossConfigSchema,
  artifact: artifactConfigSchema,
  upgrade: upgradeConfigSchema,
  wave: waveConfigSchema,
  difficultyScaling: difficultyScalingConfigSchema,
  economy: economyConfigSchema,
  researchNode: researchNodeConfigSchema,
  sector: sectorConfigSchema,
} as const;

export type ConfigDomain = keyof typeof configSchemas;
