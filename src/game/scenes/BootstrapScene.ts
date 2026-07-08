import Phaser from 'phaser';
import { fetchAndLoadConfigs } from '$game/config/loader';
import { eventBridge } from '$app/services/gameBridge';

export const CONFIG_REGISTRY_KEY = 'configRegistries';

export class BootstrapScene extends Phaser.Scene {
  constructor() {
    super('Bootstrap');
  }

  async create(): Promise<void> {
    const registries = await fetchAndLoadConfigs();
    this.registry.set(CONFIG_REGISTRY_KEY, registries);

    eventBridge.emit('game-ready', undefined);
    this.scene.start('Game');
  }
}
