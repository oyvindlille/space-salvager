import { describe, expect, it } from 'vitest';
import { canUnlockNode } from './researchTree';
import type { ResearchNodeConfig } from '$game/config/schemas';

function node(overrides: Partial<ResearchNodeConfig> = {}): ResearchNodeConfig {
  return {
    id: 'research_damage_2',
    version: 1,
    branch: 'damage',
    name: 'Overcharged Cells',
    cost: 150,
    prerequisiteIds: ['research_damage_1'],
    effect: { stat: 'criticalDamage', modifierType: 'percent', amount: 0.1 },
    ...overrides,
  };
}

describe('canUnlockNode', () => {
  it('is false if already unlocked', () => {
    expect(canUnlockNode(node(), ['research_damage_1', 'research_damage_2'], 1000)).toBe(false);
  });

  it('is false if a prerequisite is missing', () => {
    expect(canUnlockNode(node(), [], 1000)).toBe(false);
  });

  it('is false if research is short of cost', () => {
    expect(canUnlockNode(node(), ['research_damage_1'], 100)).toBe(false);
  });

  it('is true once prerequisites are met and cost is affordable', () => {
    expect(canUnlockNode(node(), ['research_damage_1'], 150)).toBe(true);
  });

  it('has no prerequisites required for a root node', () => {
    expect(canUnlockNode(node({ prerequisiteIds: [] }), [], 150)).toBe(true);
  });
});
