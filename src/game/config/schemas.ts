import { z } from 'zod';

// Minimal starter schemas for Phase 0/1. Extended per-domain as content lands (Phase 2+).

export const weaponConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  name: z.string(),
  damage: z.number().positive(),
  cooldownMs: z.number().positive(),
  projectileSpeed: z.number().positive(),
  projectileCount: z.number().int().positive(),
});
export type WeaponConfig = z.infer<typeof weaponConfigSchema>;

export const enemyConfigSchema = z.object({
  id: z.string(),
  version: z.number().int().nonnegative(),
  name: z.string(),
  health: z.number().positive(),
  moveSpeed: z.number().positive(),
  contactDamage: z.number().nonnegative(),
});
export type EnemyConfig = z.infer<typeof enemyConfigSchema>;

export const configSchemas = {
  weapon: weaponConfigSchema,
  enemy: enemyConfigSchema,
} as const;

export type ConfigDomain = keyof typeof configSchemas;
