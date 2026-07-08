import { cloudSyncStore } from '$app/stores/cloudSyncStore';
import { logAnalyticsEvent } from './analyticsService';
import { ensureAnonymousAuth } from './authService';
import { fetchAndApplyRemoteConfig, fetchDailyEvent } from './backendDataService';
import { pullCloudSaveOnLaunch, pushCloudSave, type PullCloudSaveResult } from './cloudSyncService';
import { isOnline, isSupabaseConfigured } from './supabaseClient';

const AUTOSAVE_PUSH_INTERVAL = 5;

let autosaveCount = 0;

/**
 * Boots Phase 7 backend services after local Dexie load. Every step is best-effort — the game
 * must remain fully playable when Supabase is unconfigured or the device is offline.
 */
export async function initBackendServices(): Promise<PullCloudSaveResult> {
  if (!isSupabaseConfigured()) {
    cloudSyncStore.setStatus('offline');
    return { status: 'skipped' };
  }

  if (!isOnline()) {
    cloudSyncStore.setStatus('offline');
    return { status: 'skipped' };
  }

  cloudSyncStore.setStatus('syncing');

  const auth = await ensureAnonymousAuth();
  if (auth) {
    cloudSyncStore.setAccountLabel(`Anonymous · ${auth.userId.slice(0, 8)}…`);
  }

  await Promise.all([fetchAndApplyRemoteConfig(), fetchDailyEvent()]);

  const pullResult = await pullCloudSaveOnLaunch();
  if (pullResult.status === 'conflict' && pullResult.conflict) {
    cloudSyncStore.setPendingConflict(pullResult.conflict);
    cloudSyncStore.setStatus('idle');
    return pullResult;
  }

  if (pullResult.status === 'applied') {
    cloudSyncStore.setLastSyncedAt(Date.now());
  } else {
    cloudSyncStore.setStatus('synced');
  }

  logAnalyticsEvent('app_open', { cloud_sync: pullResult.status });
  return pullResult;
}

/** Called from SaveManager autosave — pushes every Nth save and on explicit checkpoints. */
export async function maybePushCloudSave(reason: string, force = false): Promise<void> {
  if (!isSupabaseConfigured() || !isOnline()) return;

  if (!force) {
    autosaveCount += 1;
    if (autosaveCount % AUTOSAVE_PUSH_INTERVAL !== 0) return;
  }

  cloudSyncStore.setStatus('syncing');
  const ok = await pushCloudSave(reason);
  if (ok) {
    cloudSyncStore.setLastSyncedAt(Date.now());
  } else {
    cloudSyncStore.setStatus('error');
  }
}

export function registerCloudSyncLifecycleHooks(): void {
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') {
      void pushCloudSave('background').then((ok) => {
        if (ok) cloudSyncStore.setLastSyncedAt(Date.now());
      });
    }
  });
}

export async function syncNow(): Promise<boolean> {
  cloudSyncStore.setStatus('syncing');
  const ok = await pushCloudSave('manual');
  if (ok) {
    cloudSyncStore.setLastSyncedAt(Date.now());
  } else {
    cloudSyncStore.setStatus(isOnline() ? 'error' : 'offline');
  }
  return ok;
}
