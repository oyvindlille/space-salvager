import type { PlayerStatKey } from '$game/systems/stats';

/**
 * Starting player stat baseline for a fresh run. Unlike weapon/enemy/etc. content, these are
 * engine-level defaults rather than authored balance data, so they live as a constant rather than
 * a JSON config domain — revisit if Phase 4 meta progression needs to persist stat growth here.
 */
export const PLAYER_BASE_STATS: Record<PlayerStatKey, number> = {
  health: 100,
  shield: 0,
  armor: 0,
  movementSpeed: 220,
  pickupRadius: 60,
  criticalChance: 0.05,
  criticalDamage: 1.5,
  fireRate: 0,
  projectileSpeed: 0,
  projectileSize: 0,
  luck: 0,
  xpGain: 0,
  creditGain: 0,
  salvageMultiplier: 0,
};
