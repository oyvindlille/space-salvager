import type { WeaponConfig } from '$game/config/schemas';

export interface WeaponLevelMultipliers {
  damageMultiplier: number;
  cooldownMultiplier: number;
}

/**
 * A weapon at level N (1..`maxLevel`) deals `perLevelDamagePct` more damage and fires
 * `perLevelCooldownReductionPct` faster per level above 1 — pure so the curve is unit-testable
 * independent of `GameScene`'s dispatch code.
 */
export function computeLevelMultipliers(
  config: WeaponConfig,
  level: number,
): WeaponLevelMultipliers {
  const steps = Math.max(0, Math.min(level, config.maxLevel) - 1);
  return {
    damageMultiplier: 1 + config.perLevelDamagePct * steps,
    cooldownMultiplier: Math.max(0.1, 1 - config.perLevelCooldownReductionPct * steps),
  };
}

/** Clamped level-up: never exceeds `maxLevel`. */
export function levelUpWeapon(level: number, maxLevel: number, amount = 1): number {
  return Math.min(maxLevel, level + amount);
}

/**
 * A weapon evolves once it's at `maxLevel` and the player has the artifact its `EvolutionConfig`
 * requires equipped for the run.
 */
export function canEvolve(
  config: WeaponConfig,
  level: number,
  equippedArtifactIds: string[],
): boolean {
  return (
    level >= config.maxLevel &&
    config.evolution !== undefined &&
    equippedArtifactIds.includes(config.evolution.requiresArtifactId)
  );
}
