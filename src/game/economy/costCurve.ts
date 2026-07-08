/**
 * Shared cost-curve math for every repeatable meta-progression node (Hangar, Crew, Artifact Vault):
 * `cost(level) = baseCost * costGrowth ^ level`, where `level` is the current (already-purchased)
 * level — i.e. the cost to go from `level` to `level + 1`.
 */
export function costForLevel(baseCost: number, costGrowth: number, level: number): number {
  return Math.round(baseCost * costGrowth ** level);
}

/** Whether a node at `currentLevel` (< `maxLevel`) can afford its next level with `available` funds. */
export function canAffordNextLevel(
  currentLevel: number,
  maxLevel: number,
  baseCost: number,
  costGrowth: number,
  available: number,
): boolean {
  if (currentLevel >= maxLevel) return false;
  return available >= costForLevel(baseCost, costGrowth, currentLevel);
}
