import type { ComponentRegistry } from '$game/entities/componentRegistry';
import type { WeaponMountComponent } from '$game/entities/components';

/** Ticks weapon cooldowns; callers reset `cooldownRemainingMs` via `WeaponConfig` after a fire. */
export class WeaponSystem {
  tick(dt: number, weapons: ComponentRegistry<WeaponMountComponent>): string[] {
    const ready: string[] = [];
    for (const [entityId, component] of weapons.entries()) {
      if (component.cooldownRemainingMs <= 0) {
        ready.push(entityId);
        continue;
      }
      component.cooldownRemainingMs = Math.max(0, component.cooldownRemainingMs - dt);
      if (component.cooldownRemainingMs <= 0) {
        ready.push(entityId);
      }
    }
    return ready;
  }
}
