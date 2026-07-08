import { writable } from 'svelte/store';
import type { CloudSyncConflict } from '$app/services/cloudSyncService';

export type CloudSyncStatus = 'idle' | 'syncing' | 'synced' | 'offline' | 'error';

export interface CloudSyncState {
  status: CloudSyncStatus;
  lastSyncedAt: number | null;
  pendingConflict: CloudSyncConflict | null;
  accountLabel: string | null;
}

function createCloudSyncStore() {
  const store = writable<CloudSyncState>({
    status: 'idle',
    lastSyncedAt: null,
    pendingConflict: null,
    accountLabel: null,
  });
  const { subscribe, update, set } = store;

  return {
    subscribe,
    setStatus(status: CloudSyncStatus) {
      update((s) => ({ ...s, status }));
    },
    setLastSyncedAt(timestamp: number) {
      update((s) => ({ ...s, lastSyncedAt: timestamp, status: 'synced' }));
    },
    setPendingConflict(conflict: CloudSyncConflict | null) {
      update((s) => ({ ...s, pendingConflict: conflict }));
    },
    setAccountLabel(label: string | null) {
      update((s) => ({ ...s, accountLabel: label }));
    },
    reset() {
      set({
        status: 'idle',
        lastSyncedAt: null,
        pendingConflict: null,
        accountLabel: null,
      });
    },
  };
}

export const cloudSyncStore = createCloudSyncStore();
