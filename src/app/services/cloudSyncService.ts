import { configureAdsService } from '$app/services/adsService';
import { metaStore } from '$app/stores/metaStore';
import { playerStore } from '$app/stores/playerStore';
import { settingsStore } from '$app/stores/settingsStore';
import { db } from '$game/save/dexie';
import { SAVE_VERSION } from '$game/save/schema';
import { getAuthState } from './authService';
import {
    getBlobRevision,
    getBlobTimestamp,
    isValidCloudSaveBlob,
    type CloudSaveBlob,
} from './cloudSaveTypes';
import { getSupabaseClient, isOnline, isSupabaseConfigured } from './supabaseClient';

export const CLOUD_DIVERGENCE_THRESHOLD_MS = 60_000;

export type CloudSyncResolution = 'use_local' | 'use_cloud' | 'no_op';

export interface CloudSaveRow {
  updated_at: string;
  local_revision: number;
  save_blob: CloudSaveBlob;
}

export interface CloudSyncConflict {
  local: CloudSaveBlob;
  cloud: CloudSaveBlob;
  localTimestamp: number;
  cloudTimestamp: number;
}

export interface PullCloudSaveResult {
  status: 'applied' | 'conflict' | 'skipped' | 'no_cloud';
  conflict?: CloudSyncConflict;
}

/** Collects every Dexie table into a versioned blob for upload. */
export async function collectLocalSaveBlob(): Promise<CloudSaveBlob> {
  const [player, inventory, settings, statistics, artifacts, achievements] = await Promise.all([
    db.player.get('player'),
    db.inventory.get('inventory'),
    db.settings.get('settings'),
    db.statistics.get('statistics'),
    db.artifacts.toArray(),
    db.achievements.toArray(),
  ]);

  if (!player || !inventory || !settings || !statistics) {
    throw new Error('Cannot collect cloud save — local records missing');
  }

  return {
    saveVersion: SAVE_VERSION,
    player,
    inventory,
    settings,
    statistics,
    artifacts,
    achievements,
  };
}

/** Writes a cloud blob into Dexie and reloads in-memory stores. */
export async function applyCloudSaveBlob(blob: CloudSaveBlob): Promise<void> {
  await Promise.all([
    db.player.put(blob.player),
    db.inventory.put(blob.inventory),
    db.settings.put(blob.settings),
    db.statistics.put(blob.statistics),
    db.artifacts.clear().then(() => db.artifacts.bulkPut(blob.artifacts)),
    db.achievements.clear().then(() => db.achievements.bulkPut(blob.achievements)),
  ]);

  await Promise.all([playerStore.reload(), metaStore.reload(), settingsStore.reload()]);
  const settings = await db.settings.get('settings');
  configureAdsService(settings?.adsRemoved ?? false);
}

/** Returns true when meaningful progression fields differ between two blobs. */
export function hasMeaningfulDivergence(local: CloudSaveBlob, cloud: CloudSaveBlob): boolean {
  if (local.player.credits !== cloud.player.credits) return true;
  if (local.player.research !== cloud.player.research) return true;
  if (local.player.sectorReached !== cloud.player.sectorReached) return true;
  if (local.player.salvageTokens !== cloud.player.salvageTokens) return true;
  if (local.statistics.highestWave !== cloud.statistics.highestWave) return true;
  if (local.inventory.ownedWeaponIds.join(',') !== cloud.inventory.ownedWeaponIds.join(',')) {
    return true;
  }
  if (local.inventory.equippedWeaponIds.join(',') !== cloud.inventory.equippedWeaponIds.join(',')) {
    return true;
  }
  return false;
}

/**
 * Pure conflict resolver — last-write-wins by timestamp unless both saves diverge meaningfully
 * AND the cloud is newer by more than the threshold, in which case the caller should prompt.
 */
export function resolveCloudSyncConflict(
  local: CloudSaveBlob,
  cloud: CloudSaveBlob,
  now = Date.now(),
): CloudSyncResolution | 'needs_confirmation' {
  const localTs = getBlobTimestamp(local);
  const cloudTs = getBlobTimestamp(cloud);

  if (localTs === cloudTs && getBlobRevision(local) === getBlobRevision(cloud)) {
    return 'no_op';
  }

  const diverged = hasMeaningfulDivergence(local, cloud);
  const cloudNewer = cloudTs > localTs;
  const localNewer = localTs > cloudTs;

  if (diverged && cloudNewer && cloudTs - localTs >= CLOUD_DIVERGENCE_THRESHOLD_MS) {
    return 'needs_confirmation';
  }

  if (cloudNewer) return 'use_cloud';
  if (localNewer) return 'use_local';
  // Same timestamp but different revision — prefer higher revision.
  return getBlobRevision(cloud) > getBlobRevision(local) ? 'use_cloud' : 'use_local';
}

async function fetchCloudSaveRow(userId: string): Promise<CloudSaveRow | undefined> {
  const supabase = getSupabaseClient();
  if (!supabase) return undefined;

  const { data, error } = await supabase
    .from('cloud_saves')
    .select('updated_at, local_revision, save_blob')
    .eq('user_id', userId)
    .maybeSingle();

  if (error) {
    console.warn('[cloud-sync] pull failed:', error.message);
    return undefined;
  }

  if (!data || !isValidCloudSaveBlob(data.save_blob)) return undefined;
  return data as CloudSaveRow;
}

/** Pulls cloud save on launch and applies or surfaces a conflict for user confirmation. */
export async function pullCloudSaveOnLaunch(): Promise<PullCloudSaveResult> {
  if (!isSupabaseConfigured() || !isOnline()) {
    return { status: 'skipped' };
  }

  const auth = getAuthState();
  if (!auth) return { status: 'skipped' };

  const row = await fetchCloudSaveRow(auth.userId);
  if (!row) return { status: 'no_cloud' };

  const local = await collectLocalSaveBlob();
  const cloud = row.save_blob;
  const resolution = resolveCloudSyncConflict(local, cloud);

  if (resolution === 'needs_confirmation') {
    return {
      status: 'conflict',
      conflict: {
        local,
        cloud,
        localTimestamp: getBlobTimestamp(local),
        cloudTimestamp: getBlobTimestamp(cloud),
      },
    };
  }

  if (resolution === 'use_cloud') {
    await applyCloudSaveBlob(cloud);
    return { status: 'applied' };
  }

  return { status: 'skipped' };
}

export async function resolveCloudSaveConflict(choice: 'local' | 'cloud'): Promise<void> {
  const auth = getAuthState();
  if (!auth) return;

  if (choice === 'cloud') {
    const row = await fetchCloudSaveRow(auth.userId);
    if (row?.save_blob) {
      await applyCloudSaveBlob(row.save_blob);
    }
    return;
  }

  await pushCloudSave('conflict_resolved_local');
}

/** Uploads the current local blob. No-op when offline or unconfigured. */
export async function pushCloudSave(reason: string): Promise<boolean> {
  if (!isSupabaseConfigured() || !isOnline()) return false;

  const auth = getAuthState();
  if (!auth) return false;

  const supabase = getSupabaseClient();
  if (!supabase) return false;

  try {
    const blob = await collectLocalSaveBlob();
    const timestamp = getBlobTimestamp(blob);
    const revision = getBlobRevision(blob);

    const { error } = await supabase.from('cloud_saves').upsert(
      {
        user_id: auth.userId,
        save_version: blob.saveVersion,
        updated_at: new Date(timestamp).toISOString(),
        local_revision: revision,
        credits: blob.player.credits,
        sector_reached: blob.player.sectorReached,
        highest_wave: blob.statistics.highestWave,
        save_blob: blob,
      },
      { onConflict: 'user_id' },
    );

    if (error) {
      console.warn(`[cloud-sync] push (${reason}) failed:`, error.message);
      return false;
    }

    return true;
  } catch (err) {
    console.warn(`[cloud-sync] push (${reason}) error:`, err);
    return false;
  }
}
