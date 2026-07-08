import { describe, expect, it } from 'vitest';
import { ComponentRegistry } from '$game/entities/componentRegistry';
import type { WeaponMountComponent } from '$game/entities/components';
import { WeaponSystem } from './weaponSystem';

describe('WeaponSystem', () => {
  it('counts down cooldown and reports ready entities once it hits zero', () => {
    const weapons = new ComponentRegistry<WeaponMountComponent>();
    weapons.set('turret', { weaponId: 'pulse_cannon', cooldownRemainingMs: 500, level: 1 });
    const system = new WeaponSystem();

    expect(system.tick(300, weapons)).toEqual([]);
    expect(system.tick(300, weapons)).toEqual(['turret']);
  });

  it('reports entities already at zero cooldown without mutating them', () => {
    const weapons = new ComponentRegistry<WeaponMountComponent>();
    weapons.set('turret', { weaponId: 'pulse_cannon', cooldownRemainingMs: 0, level: 1 });

    expect(new WeaponSystem().tick(16, weapons)).toEqual(['turret']);
    expect(weapons.get('turret')?.cooldownRemainingMs).toBe(0);
  });
});
