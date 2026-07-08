import {
  configSchemas,
  type ArtifactConfig,
  type ArtifactVaultConfig,
  type BossConfig,
  type CrewConfig,
  type DifficultyScalingConfig,
  type DroneConfig,
  type EconomyConfig,
  type EnemyConfig,
  type HangarNodeConfig,
  type IdleConfig,
  type PrestigeConfig,
  type ResearchNodeConfig,
  type SectorConfig,
  type UpgradeConfig,
  type WaveConfig,
  type WeaponConfig,
  type WeaponUnlockConfig,
} from './schemas';
import { ConfigRegistry } from './registry';

export interface ConfigRegistries {
  weapons: ConfigRegistry<WeaponConfig>;
  enemies: ConfigRegistry<EnemyConfig>;
  bosses: ConfigRegistry<BossConfig>;
  artifacts: ConfigRegistry<ArtifactConfig>;
  upgrades: ConfigRegistry<UpgradeConfig>;
  waves: ConfigRegistry<WaveConfig>;
  difficultyScaling: ConfigRegistry<DifficultyScalingConfig>;
  economy: ConfigRegistry<EconomyConfig>;
  researchNodes: ConfigRegistry<ResearchNodeConfig>;
  sectors: ConfigRegistry<SectorConfig>;
  hangarNodes: ConfigRegistry<HangarNodeConfig>;
  drones: ConfigRegistry<DroneConfig>;
  weaponUnlocks: ConfigRegistry<WeaponUnlockConfig>;
  crew: ConfigRegistry<CrewConfig>;
  artifactVault: ConfigRegistry<ArtifactVaultConfig>;
  prestige: ConfigRegistry<PrestigeConfig>;
  idle: ConfigRegistry<IdleConfig>;
}

export type RawConfigs = { [K in keyof ConfigRegistries]: unknown[] };

/** Maps each registry key to its Zod schema — keeps `loadConfigs` from repeating itself per domain. */
const domainSchemas = {
  weapons: configSchemas.weapon,
  enemies: configSchemas.enemy,
  bosses: configSchemas.boss,
  artifacts: configSchemas.artifact,
  upgrades: configSchemas.upgrade,
  waves: configSchemas.wave,
  difficultyScaling: configSchemas.difficultyScaling,
  economy: configSchemas.economy,
  researchNodes: configSchemas.researchNode,
  sectors: configSchemas.sector,
  hangarNodes: configSchemas.hangarNode,
  drones: configSchemas.drone,
  weaponUnlocks: configSchemas.weaponUnlock,
  crew: configSchemas.crew,
  artifactVault: configSchemas.artifactVault,
  prestige: configSchemas.prestige,
  idle: configSchemas.idle,
} satisfies { [K in keyof ConfigRegistries]: { parse: (v: unknown) => unknown } };

/**
 * Validates raw JSON against the Zod schema for its domain and throws with a
 * file-identifying message on failure — config bugs must fail loudly at boot,
 * never surface as silent NaN stats mid-run.
 */
function validateAll<T>(domain: string, schema: { parse: (v: unknown) => T }, raw: unknown[]): T[] {
  return raw.map((entry, index) => {
    try {
      return schema.parse(entry);
    } catch (err) {
      throw new Error(`Invalid ${domain} config at index ${index}: ${(err as Error).message}`);
    }
  });
}

export function loadConfigs(raw: RawConfigs): ConfigRegistries {
  const registries: Record<string, ConfigRegistry<{ id: string }>> = {};

  for (const domain of Object.keys(domainSchemas) as (keyof ConfigRegistries)[]) {
    const registry = new ConfigRegistry<{ id: string }>();
    const schema = domainSchemas[domain] as { parse: (v: unknown) => { id: string } };
    registry.load(validateAll(domain, schema, raw[domain]));
    registries[domain] = registry;
  }

  return registries as unknown as ConfigRegistries;
}
