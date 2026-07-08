import type { PrestigeConfig } from '$game/config/schemas';

/** Pure predicate: Prestige unlocks once the player has reached `PrestigeConfig.minSectorToPrestige`. */
export function canPrestige(config: PrestigeConfig, sectorReached: number): boolean {
  return sectorReached >= config.minSectorToPrestige;
}

/**
 * Salvage Tokens awarded by a prestige cycle: a flat base plus a per-sector-reached bonus, so
 * clearing further before prestiging is rewarded even though Credits/Weapons/run-upgrades reset.
 */
export function calculateSalvageTokens(config: PrestigeConfig, sectorReached: number): number {
  return Math.round(config.salvageTokensBase + config.salvageTokensPerSector * sectorReached);
}
