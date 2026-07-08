import type {
    AchievementRecord,
    ArtifactRecord,
    InventoryRecord,
    PlayerRecord,
    SettingsRecord,
    StatisticsRecord,
} from '$game/save/schema';
import { SAVE_VERSION } from '$game/save/schema';

/** Full local save snapshot uploaded to `cloud_saves.save_blob`. */
export interface CloudSaveBlob {
  saveVersion: number;
  player: PlayerRecord;
  inventory: InventoryRecord;
  settings: SettingsRecord;
  statistics: StatisticsRecord;
  artifacts: ArtifactRecord[];
  achievements: AchievementRecord[];
}

export function getBlobTimestamp(blob: CloudSaveBlob): number {
  const timestamps = [
    blob.player.updatedAt,
    blob.inventory.updatedAt,
    blob.settings.updatedAt,
    blob.statistics.updatedAt,
    ...blob.artifacts.map((a) => a.updatedAt),
    ...blob.achievements.map((a) => a.updatedAt),
  ];
  return Math.max(...timestamps, 0);
}

export function getBlobRevision(blob: CloudSaveBlob): number {
  const revisions = [
    blob.player.localRevision,
    blob.inventory.localRevision,
    blob.settings.localRevision,
    blob.statistics.localRevision,
    ...blob.artifacts.map((a) => a.localRevision),
    ...blob.achievements.map((a) => a.localRevision),
  ];
  return Math.max(...revisions, 0);
}

export function isValidCloudSaveBlob(value: unknown): value is CloudSaveBlob {
  if (!value || typeof value !== 'object') return false;
  const blob = value as Partial<CloudSaveBlob>;
  return (
    blob.saveVersion === SAVE_VERSION &&
    !!blob.player &&
    !!blob.inventory &&
    !!blob.settings &&
    !!blob.statistics &&
    Array.isArray(blob.artifacts) &&
    Array.isArray(blob.achievements)
  );
}
