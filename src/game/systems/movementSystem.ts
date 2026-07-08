import type { ComponentRegistry } from '$game/entities/componentRegistry';
import type { MovementComponent } from '$game/entities/components';

export interface Positionable {
  x: number;
  y: number;
}

/** Applies each entity's `MovementComponent` velocity to its position. Pure data — no Phaser dependency. */
export class MovementSystem {
  update(
    dt: number,
    movement: ComponentRegistry<MovementComponent>,
    positions: Map<string, Positionable>,
  ): void {
    const dtSeconds = dt / 1000;
    for (const [entityId, component] of movement.entries()) {
      const position = positions.get(entityId);
      if (!position) continue;
      position.x += component.velocityX * dtSeconds;
      position.y += component.velocityY * dtSeconds;
    }
  }
}
