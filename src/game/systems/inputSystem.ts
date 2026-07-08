export interface Vec2 {
  x: number;
  y: number;
}

/**
 * Translates a drag target into a velocity vector — pure math, no Phaser dependency, so it's
 * unit-testable independent of `GameScene`'s Arcade Physics wiring.
 */
export class InputSystem {
  /** Returns the velocity to apply this frame; zero once within `stopDistance` of the target. */
  computeVelocity(position: Vec2, target: Vec2 | null, maxSpeed: number, stopDistance = 2): Vec2 {
    if (!target) return { x: 0, y: 0 };

    const dx = target.x - position.x;
    const dy = target.y - position.y;
    const distance = Math.hypot(dx, dy);
    if (distance < stopDistance) return { x: 0, y: 0 };

    const scale = maxSpeed / distance;
    return { x: dx * scale, y: dy * scale };
  }
}
