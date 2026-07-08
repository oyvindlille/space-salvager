import { describe, expect, it } from 'vitest';
import { calculateSalvageTokens, canPrestige } from './prestigeFormula';
import type { PrestigeConfig } from '$game/config/schemas';

const config: PrestigeConfig = {
  id: 'default',
  version: 1,
  minSectorToPrestige: 5,
  salvageTokensBase: 10,
  salvageTokensPerSector: 5,
};

describe('canPrestige', () => {
  it('is false before reaching the minimum sector', () => {
    expect(canPrestige(config, 4)).toBe(false);
  });

  it('is true once the minimum sector is reached', () => {
    expect(canPrestige(config, 5)).toBe(true);
    expect(canPrestige(config, 6)).toBe(true);
  });
});

describe('calculateSalvageTokens', () => {
  it('awards the base amount plus a per-sector bonus', () => {
    expect(calculateSalvageTokens(config, 5)).toBe(10 + 5 * 5);
    expect(calculateSalvageTokens(config, 8)).toBe(10 + 5 * 8);
  });
});
