import { describe, expect, it } from 'vitest';
import { applyArtifactEffects } from './artifactSystem';
import { createPlayerStatSheet } from './stats';
import { PLAYER_BASE_STATS } from '$game/config/playerBaseStats';
import type { ArtifactConfig } from '$game/config/schemas';

const artifacts: ArtifactConfig[] = [
  {
    id: 'broken_ai_core',
    version: 1,
    name: 'Broken AI Core',
    description: '+20 flat movement speed',
    effects: [{ kind: 'statModifier', stat: 'movementSpeed', modifierType: 'flat', amount: 20 }],
  },
  {
    id: 'quantum_battery',
    version: 1,
    name: 'Quantum Battery',
    description: '+10% Critical Chance',
    effects: [
      { kind: 'statModifier', stat: 'criticalChance', modifierType: 'percent', amount: 0.1 },
    ],
  },
];

describe('applyArtifactEffects', () => {
  it('applies every equipped artifact effect onto the stat sheet', () => {
    const stats = createPlayerStatSheet(PLAYER_BASE_STATS);
    const baseSpeed = stats.get('movementSpeed');
    const baseCrit = stats.get('criticalChance');

    applyArtifactEffects(stats, artifacts);

    expect(stats.get('movementSpeed')).toBeCloseTo(baseSpeed + 20);
    expect(stats.get('criticalChance')).toBeCloseTo(baseCrit * 1.1);
  });

  it('is a no-op with an empty artifact list', () => {
    const stats = createPlayerStatSheet(PLAYER_BASE_STATS);
    const before = stats.get('movementSpeed');
    applyArtifactEffects(stats, []);
    expect(stats.get('movementSpeed')).toBe(before);
  });
});
