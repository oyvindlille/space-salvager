import {
    createDefaultInventoryRecord,
    createDefaultPlayerRecord,
    createDefaultSettingsRecord,
    createDefaultStatisticsRecord,
    SAVE_VERSION,
} from '$game/save/schema';
import { describe, expect, it } from 'vitest';
import type { CloudSaveBlob } from './cloudSaveTypes';
import { hasMeaningfulDivergence, resolveCloudSyncConflict } from './cloudSyncService';

function makeBlob(overrides?: {
  player?: Partial<ReturnType<typeof createDefaultPlayerRecord>>;
  statistics?: Partial<ReturnType<typeof createDefaultStatisticsRecord>>;
}): CloudSaveBlob {
  const now = 1_000_000;
  return {
    saveVersion: SAVE_VERSION,
    player: { ...createDefaultPlayerRecord(now), ...overrides?.player },
    inventory: createDefaultInventoryRecord(now),
    settings: createDefaultSettingsRecord(now),
    statistics: { ...createDefaultStatisticsRecord(now), ...overrides?.statistics },
    artifacts: [],
    achievements: [],
  };
}

describe('hasMeaningfulDivergence', () => {
  it('returns false for identical blobs', () => {
    const blob = makeBlob();
    expect(hasMeaningfulDivergence(blob, makeBlob())).toBe(false);
  });

  it('detects credits divergence', () => {
    const local = makeBlob();
    const cloud = makeBlob({ player: { credits: 500 } });
    expect(hasMeaningfulDivergence(local, cloud)).toBe(true);
  });
});

describe('resolveCloudSyncConflict', () => {
  it('returns no_op when timestamps and revisions match', () => {
    const blob = makeBlob();
    expect(resolveCloudSyncConflict(blob, makeBlob())).toBe('no_op');
  });

  it('prefers newer cloud save when no meaningful divergence', () => {
    const local = makeBlob({ player: { updatedAt: 1000, localRevision: 1 } });
    const cloud = makeBlob({ player: { updatedAt: 2000, localRevision: 2 } });
    expect(resolveCloudSyncConflict(local, cloud)).toBe('use_cloud');
  });

  it('prefers newer local save when no meaningful divergence', () => {
    const local = makeBlob({ player: { updatedAt: 3000, localRevision: 3 } });
    const cloud = makeBlob({ player: { updatedAt: 2000, localRevision: 2 } });
    expect(resolveCloudSyncConflict(local, cloud)).toBe('use_local');
  });

  it('needs confirmation when cloud is much newer and progression diverged', () => {
    const local = makeBlob({
      player: { credits: 100, updatedAt: 1_000_000, localRevision: 5 },
    });
    const cloud = makeBlob({
      player: { credits: 9_000, updatedAt: 1_000_000 + 120_000, localRevision: 8 },
    });
    expect(resolveCloudSyncConflict(local, cloud)).toBe('needs_confirmation');
  });

  it('auto-applies cloud when divergence is minor despite cloud being newer', () => {
    const local = makeBlob({ player: { updatedAt: 1_000_000, localRevision: 5 } });
    const cloud = makeBlob({ player: { updatedAt: 1_000_000 + 120_000, localRevision: 8 } });
    expect(resolveCloudSyncConflict(local, cloud)).toBe('use_cloud');
  });
});
