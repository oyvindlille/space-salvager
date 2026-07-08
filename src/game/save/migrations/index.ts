import { SAVE_VERSION } from '../schema';

type Migration = (old: unknown) => unknown;

/**
 * Keyed by the version being migrated FROM (e.g. `migrations[1]` transforms a v1 shape into v2).
 * Add an entry here whenever `SAVE_VERSION` in `../schema` is bumped — none exist yet since this
 * is still the first save version.
 */
export const migrations: Record<number, Migration> = {};

export function migrateToLatest(fromVersion: number, data: unknown): unknown {
  let version = fromVersion;
  let migrated = data;
  while (version < SAVE_VERSION) {
    const migrate = migrations[version];
    if (!migrate) {
      throw new Error(`No migration registered from save version ${version} to ${version + 1}`);
    }
    migrated = migrate(migrated);
    version += 1;
  }
  return migrated;
}
