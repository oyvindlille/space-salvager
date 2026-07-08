import Phaser from 'phaser';

/**
 * Manual object pool for pooled circle GameObjects (projectiles/enemies/XP orbs) — bullet-heaven
 * spawn volume will thrash GC without pooling, per `CLAUDE.md`'s performance-budget rule.
 */
export class CirclePool {
  private readonly pool: Phaser.GameObjects.Arc[] = [];

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly group: Phaser.Physics.Arcade.Group,
    private readonly radius: number,
    private readonly color: number,
  ) {}

  acquire(x: number, y: number): Phaser.GameObjects.Arc {
    let obj = this.pool.find((candidate) => !candidate.active);
    if (!obj) {
      obj = this.scene.add.circle(x, y, this.radius, this.color);
      this.scene.physics.add.existing(obj);
      this.group.add(obj);
      this.pool.push(obj);
    }

    obj.setPosition(x, y);
    obj.setActive(true);
    obj.setVisible(true);
    const body = obj.body as Phaser.Physics.Arcade.Body;
    body.enable = true;
    body.reset(x, y);
    return obj;
  }

  release(obj: Phaser.GameObjects.Arc): void {
    obj.setActive(false);
    obj.setVisible(false);
    const body = obj.body as Phaser.Physics.Arcade.Body;
    body.enable = false;
    body.stop();
  }

  releaseAll(): void {
    for (const obj of this.pool) {
      this.release(obj);
    }
  }
}
