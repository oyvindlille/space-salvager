import { applyAudioVolumes } from '$app/services/audioService';
import { db } from '$game/save/dexie';
import { createDefaultSettingsRecord, type SettingsRecord } from '$game/save/schema';
import { get, writable } from 'svelte/store';

function createSettingsStore() {
  const store = writable<SettingsRecord | undefined>(undefined);
  const { subscribe, set } = store;

  async function load(): Promise<void> {
    const existing = await db.settings.get('settings');
    const record = existing ?? createDefaultSettingsRecord(Date.now());
    if (!existing) {
      await db.settings.put(record);
    }
    set(record);
    applyAudioVolumes(record);
  }

  async function update(patch: Partial<SettingsRecord>): Promise<void> {
    const current = get(store);
    if (!current) return;
    const updated: SettingsRecord = {
      ...current,
      ...patch,
      updatedAt: Date.now(),
      localRevision: current.localRevision + 1,
    };
    await db.settings.put(updated);
    set(updated);
    applyAudioVolumes(updated);
  }

  async function reload(): Promise<void> {
    const existing = await db.settings.get('settings');
    if (!existing) return;
    set(existing);
    applyAudioVolumes(existing);
  }

  return { subscribe, load, reload, update };
}

export const settingsStore = createSettingsStore();
