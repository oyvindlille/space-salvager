import { describe, expect, it } from 'vitest';
import { SAVE_VERSION } from '../schema';
import { migrateToLatest } from './index';

describe('migrateToLatest', () => {
  it('returns data unchanged when already at the latest version', () => {
    const data = { foo: 'bar' };
    expect(migrateToLatest(SAVE_VERSION, data)).toBe(data);
  });

  it('throws when a required migration step is missing', () => {
    expect(() => migrateToLatest(SAVE_VERSION - 2, {})).toThrow(/No migration registered/);
  });

  it('migrates a v1 PlayerRecord-shaped blob by adding the new Phase 4 fields', () => {
    const v1Player = { id: 'player', credits: 10, updatedAt: 1, localRevision: 0 };
    const migrated = migrateToLatest(1, v1Player) as Record<string, unknown>;
    expect(migrated).toMatchObject({
      id: 'player',
      credits: 10,
      hangarLevels: {},
      researchUnlockedIds: [],
      crewLevels: {},
      artifactVaultLevel: 0,
    });
    expect(typeof migrated.lastSeenAt).toBe('number');
  });

  it('migrates a v1 SettingsRecord-shaped blob by adding hasPremium', () => {
    const v1Settings = { id: 'settings', adsRemoved: false };
    const migrated = migrateToLatest(1, v1Settings) as Record<string, unknown>;
    expect(migrated).toMatchObject({ id: 'settings', adsRemoved: false, hasPremium: false });
  });
});
