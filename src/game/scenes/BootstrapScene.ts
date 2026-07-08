import Phaser from 'phaser';
import { loadConfigs, type ConfigRegistries, type RawConfigs } from '$game/config/loader';
import { eventBridge } from '$app/services/gameBridge';

export const CONFIG_REGISTRY_KEY = 'configRegistries';

/** File name per registry key — all live under `public/config/` so they're fetchable at runtime. */
const CONFIG_FILES: { [K in keyof RawConfigs]: string } = {
  weapons: 'weapons.json',
  enemies: 'enemies.json',
  bosses: 'bosses.json',
  artifacts: 'artifacts.json',
  upgrades: 'upgrades.json',
  waves: 'waves.json',
  difficultyScaling: 'difficulty-scaling.json',
  economy: 'economy.json',
  researchNodes: 'research-nodes.json',
  sectors: 'sectors.json',
  hangarNodes: 'hangar-nodes.json',
  drones: 'drones.json',
  weaponUnlocks: 'weapon-unlocks.json',
  crew: 'crew.json',
  artifactVault: 'artifact-vault.json',
  prestige: 'prestige.json',
  idle: 'idle.json',
};

export class BootstrapScene extends Phaser.Scene {
  constructor() {
    super('Bootstrap');
  }

  async create(): Promise<void> {
    const keys = Object.keys(CONFIG_FILES) as (keyof RawConfigs)[];
    const fetched = await Promise.all(
      keys.map((key) => fetch(`/config/${CONFIG_FILES[key]}`).then((r) => r.json())),
    );
    const raw = Object.fromEntries(keys.map((key, i) => [key, fetched[i]])) as RawConfigs;

    const registries: ConfigRegistries = loadConfigs(raw);
    this.registry.set(CONFIG_REGISTRY_KEY, registries);

    eventBridge.emit('game-ready', undefined);
    this.scene.start('Game');
  }
}
