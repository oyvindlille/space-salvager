import { describe, expect, it } from 'vitest';
import { canEvolve, computeLevelMultipliers, levelUpWeapon } from './weaponLeveling';
import type { WeaponConfig } from '$game/config/schemas';

const weapon: WeaponConfig = {
  id: 'pulse_cannon',
  version: 1,
  name: 'Pulse Cannon',
  type: 'projectile',
  damage: 10,
  cooldownMs: 500,
  projectileSpeed: 400,
  projectileCount: 1,
  pierceCount: 0,
  maxLevel: 5,
  perLevelDamagePct: 0.15,
  perLevelCooldownReductionPct: 0.05,
  evolution: { evolvedWeaponId: 'pulse_cannon_mk2', requiresArtifactId: 'quantum_battery' },
};

describe('computeLevelMultipliers', () => {
  it('is a no-op at level 1', () => {
    const mult = computeLevelMultipliers(weapon, 1);
    expect(mult.damageMultiplier).toBe(1);
    expect(mult.cooldownMultiplier).toBe(1);
  });

  it('scales with level up to maxLevel', () => {
    const mult = computeLevelMultipliers(weapon, 5);
    expect(mult.damageMultiplier).toBeCloseTo(1.6);
    expect(mult.cooldownMultiplier).toBeCloseTo(0.8);
  });

  it('clamps level above maxLevel to maxLevel', () => {
    const atMax = computeLevelMultipliers(weapon, 5);
    const beyond = computeLevelMultipliers(weapon, 99);
    expect(beyond).toEqual(atMax);
  });
});

describe('levelUpWeapon', () => {
  it('increments without exceeding maxLevel', () => {
    expect(levelUpWeapon(4, 5)).toBe(5);
    expect(levelUpWeapon(5, 5)).toBe(5);
    expect(levelUpWeapon(1, 5, 2)).toBe(3);
  });
});

describe('canEvolve', () => {
  it('requires max level and the artifact', () => {
    expect(canEvolve(weapon, 5, ['quantum_battery'])).toBe(true);
    expect(canEvolve(weapon, 4, ['quantum_battery'])).toBe(false);
    expect(canEvolve(weapon, 5, [])).toBe(false);
  });

  it('is false when the weapon has no evolution configured', () => {
    const noEvolution: WeaponConfig = { ...weapon, evolution: undefined };
    expect(canEvolve(noEvolution, 5, ['quantum_battery'])).toBe(false);
  });
});
