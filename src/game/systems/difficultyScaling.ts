import type { DifficultyScalingConfig } from '$game/config/schemas';

export interface DifficultyScale {
  healthMultiplier: number;
  damageMultiplier: number;
  /** Multiplies the delta added to the wave's spawn-interval clock — >1 means spawns come faster. */
  spawnRateMultiplier: number;
  /** Added (not multiplied) onto `WaveConfig.eliteChance` for this spawn. */
  eliteChanceBonus: number;
  bossHealthMultiplier: number;
}

/** Applies `DifficultyScalingConfig.perMinute` linearly against minutes elapsed in the run. */
export function computeDifficultyScale(
  config: DifficultyScalingConfig,
  elapsedMs: number,
): DifficultyScale {
  const minutes = Math.max(0, elapsedMs) / 60_000;
  const { perMinute } = config;
  return {
    healthMultiplier: 1 + perMinute.enemyHealthPct * minutes,
    damageMultiplier: 1 + perMinute.enemyDamagePct * minutes,
    spawnRateMultiplier: Math.max(0.2, 1 + perMinute.spawnCountPct * minutes),
    eliteChanceBonus: perMinute.eliteChancePct * minutes,
    bossHealthMultiplier: 1 + perMinute.bossHealthPct * minutes,
  };
}
