import type { UpgradeConfig } from '$game/config/schemas';
import type { Rng } from '$game/utils/rng';
import { weightedPick } from '$game/utils/rng';

/** Higher weight = more common. Not content config — this is the roll mechanism, not balance data. */
const RARITY_WEIGHTS: Record<UpgradeConfig['rarity'], number> = {
  common: 100,
  rare: 35,
  epic: 10,
  legendary: 2,
};

/**
 * Rolls `count` distinct upgrades from `pool`, weighted by rarity. Pure function of `rng` — same
 * seed sequence always yields the same choices, so it's directly unit-testable and replayable.
 */
export function rollChoices(rng: Rng, pool: UpgradeConfig[], count: number): UpgradeConfig[] {
  const remaining = [...pool];
  const chosen: UpgradeConfig[] = [];

  while (chosen.length < count && remaining.length > 0) {
    const weights = remaining.map((upgrade) => RARITY_WEIGHTS[upgrade.rarity]);
    const index = weightedPick(rng, weights);
    chosen.push(remaining[index]);
    remaining.splice(index, 1);
  }

  return chosen;
}
