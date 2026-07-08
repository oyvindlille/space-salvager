import { configSchemas, type EnemyConfig, type WeaponConfig } from './schemas';
import { ConfigRegistry } from './registry';

export interface ConfigRegistries {
  weapons: ConfigRegistry<WeaponConfig>;
  enemies: ConfigRegistry<EnemyConfig>;
}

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

export function loadConfigs(raw: { weapons: unknown[]; enemies: unknown[] }): ConfigRegistries {
  const weapons = new ConfigRegistry<WeaponConfig>();
  weapons.load(validateAll('weapon', configSchemas.weapon, raw.weapons));

  const enemies = new ConfigRegistry<EnemyConfig>();
  enemies.load(validateAll('enemy', configSchemas.enemy, raw.enemies));

  return { weapons, enemies };
}
