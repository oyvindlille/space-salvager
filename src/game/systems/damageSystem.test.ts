import { describe, expect, it } from 'vitest';
import { ComponentRegistry } from '$game/entities/componentRegistry';
import type { HealthComponent } from '$game/entities/components';
import { DamageSystem } from './damageSystem';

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
