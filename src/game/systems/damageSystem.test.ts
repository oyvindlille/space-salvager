import { describe, expect, it } from 'vitest';
import { ComponentRegistry } from '$game/entities/componentRegistry';
import type { HealthComponent, ShieldComponent } from '$game/entities/components';
import { DamageSystem, resolveMitigatedDamage } from './damageSystem';

describe('DamageSystem', () => {
  it('reduces current health', () => {
    const health = new ComponentRegistry<HealthComponent>();
    health.set('enemy', { current: 10, max: 10 });

    new DamageSystem().applyDamage(health, 'enemy', 4);

    expect(health.get('enemy')?.current).toBe(6);
  });

  it('clamps at zero and reports death', () => {
    const health = new ComponentRegistry<HealthComponent>();
    health.set('enemy', { current: 5, max: 10 });
    const system = new DamageSystem();

    system.applyDamage(health, 'enemy', 999);

    expect(health.get('enemy')?.current).toBe(0);
    expect(system.isDead(health, 'enemy')).toBe(true);
  });

  it('is a no-op for unknown entities', () => {
    const health = new ComponentRegistry<HealthComponent>();
    expect(() => new DamageSystem().applyDamage(health, 'missing', 1)).not.toThrow();
  });
});

describe('resolveMitigatedDamage', () => {
  it('absorbs damage with shield before touching health', () => {
    expect(resolveMitigatedDamage(20, 50, 10, 0)).toEqual({
      shieldRemaining: 10,
      healthRemaining: 50,
    });
  });

  it('spills remaining damage into health once shield is depleted', () => {
    expect(resolveMitigatedDamage(5, 50, 10, 0)).toEqual({
      shieldRemaining: 0,
      healthRemaining: 45,
    });
  });

  it('reduces damage by armor before mitigation', () => {
    expect(resolveMitigatedDamage(0, 50, 10, 4)).toEqual({
      shieldRemaining: 0,
      healthRemaining: 44,
    });
  });

  it('clamps damage to zero when armor exceeds raw damage', () => {
    expect(resolveMitigatedDamage(0, 50, 5, 20)).toEqual({
      shieldRemaining: 0,
      healthRemaining: 50,
    });
  });

  it('clamps health at zero on lethal damage', () => {
    expect(resolveMitigatedDamage(0, 5, 999, 0)).toEqual({
      shieldRemaining: 0,
      healthRemaining: 0,
    });
  });
});

describe('DamageSystem.applyMitigatedDamage', () => {
  it('drains shield then health via the registries', () => {
    const health = new ComponentRegistry<HealthComponent>();
    const shield = new ComponentRegistry<ShieldComponent>();
    health.set('player', { current: 50, max: 50 });
    shield.set('player', { current: 5, max: 25 });

    new DamageSystem().applyMitigatedDamage(shield, health, 'player', 10, 0);

    expect(shield.get('player')?.current).toBe(0);
    expect(health.get('player')?.current).toBe(45);
  });

  it('works with no shield component registered', () => {
    const health = new ComponentRegistry<HealthComponent>();
    const shield = new ComponentRegistry<ShieldComponent>();
    health.set('player', { current: 50, max: 50 });

    new DamageSystem().applyMitigatedDamage(shield, health, 'player', 10, 2);

    expect(health.get('player')?.current).toBe(42);
  });
});
