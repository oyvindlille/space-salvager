import type Phaser from 'phaser';
import type { CirclePool } from '$game/utils/circlePool';
import { computeOrbitPosition } from '$game/systems/weaponMath';
import type { Vec2 } from '$game/systems/inputSystem';

/**
 * Persistent pooled sprites orbiting a moving center point — shared by the drone, swarm, and
 * orbital-laser weapon types, which all differ only in what happens at each orbiting position, not
 * in how that position is computed.
 */
export class OrbitalRig {
  private sprites: Phaser.GameObjects.Arc[] = [];
  private angleRad = 0;

  constructor(
    private readonly pool: CirclePool,
    private readonly count: number,
    private readonly radiusPx: number,
    private readonly speedRadPerSec: number,
  ) {}

  spawn(centerX: number, centerY: number): void {
    this.sprites = Array.from({ length: this.count }, () => this.pool.acquire(centerX, centerY));
  }

  update(centerX: number, centerY: number, dtMs: number): Vec2[] {
    this.angleRad += this.speedRadPerSec * (dtMs / 1000);
    return this.sprites.map((sprite, i) => {
      const angle = this.angleRad + (i * 2 * Math.PI) / this.count;
      const pos = computeOrbitPosition({ x: centerX, y: centerY }, this.radiusPx, angle);
      sprite.setPosition(pos.x, pos.y);
      return pos;
    });
  }

  destroy(): void {
    for (const sprite of this.sprites) {
      this.pool.release(sprite);
    }
    this.sprites = [];
  }
}
