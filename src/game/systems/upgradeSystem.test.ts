import { describe, expect, it } from 'vitest';
import { createRng } from '$game/utils/rng';
import { rollChoices } from './upgradeSystem';
import type { UpgradeConfig } from '$game/config/schemas';

function makeUpgrade(id: string, rarity: UpgradeConfig['rarity']): UpgradeConfig {
  return {
    id,
    version: 1,
    name: id,
    description: id,
    rarity,
    effects: [{ kind: 'statModifier', stat: 'health', modifierType: 'flat', amount: 1 }],
  };
}

const pool: UpgradeConfig[] = [
  makeUpgrade('common_a', 'common'),
  makeUpgrade('common_b', 'common'),
  makeUpgrade('rare_a', 'rare'),
  makeUpgrade('epic_a', 'epic'),
  makeUpgrade('legendary_a', 'legendary'),
];

describe('rollChoices', () => {
  it('never returns duplicate upgrades within one roll', () => {
    const rng = createRng(42);
    const choices = rollChoices(rng, pool, 3);
    const ids = choices.map((c) => c.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('returns at most the pool size when count exceeds it', () => {
    const rng = createRng(1);
    const choices = rollChoices(rng, pool, 10);
    expect(choices).toHaveLength(pool.length);
  });

  it('favors common rarity over legendary across many rolls', () => {
    const rng = createRng(7);
    const counts: Record<string, number> = {};
    for (let i = 0; i < 2000; i += 1) {
      const [choice] = rollChoices(rng, pool, 1);
      counts[choice.rarity] = (counts[choice.rarity] ?? 0) + 1;
    }
    expect(counts.common).toBeGreaterThan(counts.legendary * 10);
  });
});
