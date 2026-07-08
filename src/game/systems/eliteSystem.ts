import type { DifficultyScalingConfig } from '$game/config/schemas';
import type { Rng } from '$game/utils/rng';

export type EliteAffix = DifficultyScalingConfig['eliteAffix'];

/** Rolls whether a freshly-spawned enemy becomes Elite, given the effective chance for this spawn. */
export function rollIsElite(rng: Rng, chance: number): boolean {
  if (chance <= 0) return false;
  return rng() < chance;
}

export interface EliteableStats {
  health: number;
  contactDamage: number;
  xpReward: number;
}

/** Applies an Elite's stat-boost affixes to a base enemy's health/damage/xp. Pure — no visuals here. */
export function applyEliteAffix<T extends EliteableStats>(base: T, affix: EliteAffix): T {
  return {
    ...base,
    health: base.health * affix.healthMultiplier,
    contactDamage: base.contactDamage * affix.damageMultiplier,
    xpReward: base.xpReward * affix.xpMultiplier,
  };
}
