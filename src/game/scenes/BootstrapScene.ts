import Phaser from 'phaser';
import { loadConfigs, type ConfigRegistries } from '$game/config/loader';
import { eventBridge } from '$app/services/gameBridge';

export const CONFIG_REGISTRY_KEY = 'configRegistries';

export class BootstrapScene extends Phaser.Scene {
  constructor() {
    super('Bootstrap');
  }

  async create(): Promise<void> {
    const [weapons, enemies] = await Promise.all([
      fetch('/config/weapons.json').then((r) => r.json()),
      fetch('/config/enemies.json').then((r) => r.json()),
    ]);

    const registries: ConfigRegistries = loadConfigs({ weapons, enemies });
    this.registry.set(CONFIG_REGISTRY_KEY, registries);

    eventBridge.emit('game-ready', undefined);
    this.scene.start('Game');
  }
}
