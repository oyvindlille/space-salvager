import type { ComponentRegistry } from '$game/entities/componentRegistry';
import type { HealthComponent, ShieldComponent } from '$game/entities/components';

export interface MitigatedDamageResult {
  shieldRemaining: number;
  healthRemaining: number;
}

/**
 * Pure mitigation math: armor flatly reduces incoming damage, then shield absorbs before health
 * does. Kept standalone (no registries) so it's trivially unit-testable.
 */
export function resolveMitigatedDamage(
  shieldCurrent: number,
  healthCurrent: number,
  rawDamage: number,
  armorFlat: number,
): MitigatedDamageResult {
  const mitigated = Math.max(0, rawDamage - Math.max(0, armorFlat));
  const shieldAbsorbed = Math.min(shieldCurrent, mitigated);
  const remainingDamage = mitigated - shieldAbsorbed;
  return {
    shieldRemaining: shieldCurrent - shieldAbsorbed,
    healthRemaining: Math.max(0, healthCurrent - remainingDamage),
  };
}

/** Applies damage to an entity's `HealthComponent`, clamped at zero. */
export class DamageSystem {
  applyDamage(health: ComponentRegistry<HealthComponent>, entityId: string, amount: number): void {
    const component = health.get(entityId);
    if (!component) return;
    component.current = Math.max(0, component.current - amount);
  }

  /** Same as `applyDamage`, but routes through armor/shield mitigation first (used for the player). */
  applyMitigatedDamage(
    shield: ComponentRegistry<ShieldComponent>,
    health: ComponentRegistry<HealthComponent>,
    entityId: string,
    rawDamage: number,
    armorFlat: number,
  ): void {
    const healthComponent = health.get(entityId);
    if (!healthComponent) return;
    const shieldComponent = shield.get(entityId);
    const result = resolveMitigatedDamage(
      shieldComponent?.current ?? 0,
      healthComponent.current,
      rawDamage,
      armorFlat,
    );
    if (shieldComponent) shieldComponent.current = result.shieldRemaining;
    healthComponent.current = result.healthRemaining;
  }

  isDead(health: ComponentRegistry<HealthComponent>, entityId: string): boolean {
    const component = health.get(entityId);
    return component !== undefined && component.current <= 0;
  }
}
