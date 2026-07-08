import { SAVE_VERSION } from '../schema';

type Migration = (old: unknown) => unknown;

/**
 * Keyed by the version being migrated FROM (e.g. `migrations[1]` transforms a v1 shape into v2).
 * Add an entry here whenever `SAVE_VERSION` in `../schema` is bumped. Not yet wired into any real
 * load path (Dexie stores are read directly and seed defaults on first launch — see
 * `app/stores/playerStore.ts`), but it's the mechanism Phase 7's cloud-sync payloads will run
 * through, so it's kept real rather than a stub.
 */
export const migrations: Record<number, Migration> = {
  /**
   * v1 -> v2 (Phase 4 meta progression): adds `PlayerRecord.lastSeenAt`/`hangarLevels`/
   * `researchUnlockedIds`/`crewLevels`/`artifactVaultLevel` and `SettingsRecord.hasPremium`.
   * Only touches records that actually have the old shape's fields (`credits` for Player,
   * `adsRemoved` for Settings) — anything else (RunHistory, Inventory, Artifacts, Achievements,
   * Statistics) is unaffected by this bump and passes through unchanged.
   */
  1: (old) => {
    if (old && typeof old === 'object') {
      const record = old as Record<string, unknown>;
      if ('credits' in record) {
        return {
          lastSeenAt: Date.now(),
          hangarLevels: {},
          researchUnlockedIds: [],
          crewLevels: {},
          artifactVaultLevel: 0,
          ...record,
        };
      }
      if ('adsRemoved' in record) {
        return { hasPremium: false, ...record };
      }
    }
    return old;
  },
};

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
