import { describe, expect, it } from 'vitest';
import { ConfigRegistry } from '$game/config/registry';
import { applyRemoteConfigPatch } from './remoteConfigService';

describe('applyRemoteConfigPatch', () => {
  it('shallow-merges economy overrides into an existing registry entry', () => {
    const economy = new ConfigRegistry<{ id: string; creditsDifficultyBonusPct: number }>();
    economy.load([{ id: 'default', creditsDifficultyBonusPct: 0.1 }]);

    const registries = { economy } as never;

    applyRemoteConfigPatch(registries, {
      economy: {
        default: { creditsDifficultyBonusPct: 0.25 },
      },
    });

    expect(economy.get('default').creditsDifficultyBonusPct).toBe(0.25);
  });

  it('ignores unknown domains', () => {
    const economy = new ConfigRegistry<{ id: string; creditsDifficultyBonusPct: number }>();
    economy.load([{ id: 'default', creditsDifficultyBonusPct: 0.1 }]);
    const registries = { economy } as never;

    applyRemoteConfigPatch(registries, {} as never);
    expect(economy.get('default').creditsDifficultyBonusPct).toBe(0.1);
  });
});
