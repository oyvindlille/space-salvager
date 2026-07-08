import type { ComponentRegistry } from '$game/entities/componentRegistry';
import type { HealthComponent } from '$game/entities/components';

/** Applies damage to an entity's `HealthComponent`, clamped at zero. */
export class DamageSystem {
  applyDamage(health: ComponentRegistry<HealthComponent>, entityId: string, amount: number): void {
    const component = health.get(entityId);
    if (!component) return;
    component.current = Math.max(0, component.current - amount);
  }

  isDead(health: ComponentRegistry<HealthComponent>, entityId: string): boolean {
    const component = health.get(entityId);
    return component !== undefined && component.current <= 0;
  }
}
