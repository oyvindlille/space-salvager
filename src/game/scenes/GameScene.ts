import Phaser from 'phaser';
import { commandBridge } from '$app/services/gameBridge';

export class GameScene extends Phaser.Scene {
  private ship!: Phaser.GameObjects.Arc;
  private pointerTarget: Phaser.Math.Vector2 | null = null;
  private paused = false;

  constructor() {
    super('Game');
  }

  create(): void {
    this.ship = this.add.circle(this.scale.width / 2, this.scale.height * 0.75, 14, 0x66ccff);

    this.input.on('pointerdown', (pointer: Phaser.Input.Pointer) => {
      this.pointerTarget = new Phaser.Math.Vector2(pointer.x, pointer.y);
    });
    this.input.on('pointermove', (pointer: Phaser.Input.Pointer) => {
      if (pointer.isDown) {
        this.pointerTarget = new Phaser.Math.Vector2(pointer.x, pointer.y);
      }
    });
    this.input.on('pointerup', () => {
      this.pointerTarget = null;
    });

    commandBridge.on('pause', () => {
      this.paused = true;
    });
    commandBridge.on('resume', () => {
      this.paused = false;
    });
  }

  update(_time: number, delta: number): void {
    if (this.paused || !this.pointerTarget) return;

    const speed = 260;
    const toTarget = this.pointerTarget
      .clone()
      .subtract(new Phaser.Math.Vector2(this.ship.x, this.ship.y));
    const distance = toTarget.length();
    if (distance < 2) return;

    const step = Math.min(distance, (speed * delta) / 1000);
    toTarget.normalize().scale(step);
    this.ship.x += toTarget.x;
    this.ship.y += toTarget.y;
  }
}
