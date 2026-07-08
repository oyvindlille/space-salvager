import { metaStore } from '$app/stores/metaStore';
import { playerStore } from '$app/stores/playerStore';
import { settingsStore } from '$app/stores/settingsStore';
import { configureAdsService } from '$app/services/adsService';
import { maybePushCloudSave } from '$app/services/backendOrchestrator';
import { db } from '$game/save/dexie';
import { SaveManager } from '$game/save/saveManager';
import { get } from 'svelte/store';
import { commandBridge } from './gameBridge';

const saveManager = new SaveManager();

/** Writes the current in-memory store snapshots back to Dexie, bumping sync bookkeeping fields. */
async function persist(): Promise<void> {
  const now = Date.now();
  const player = get(playerStore);
  const meta = get(metaStore);
  const settings = get(settingsStore);

  await Promise.all([
    player && db.player.put({ ...player, updatedAt: now, localRevision: player.localRevision + 1 }),
    meta?.inventory &&
      db.inventory.put({
        ...meta.inventory,
        updatedAt: now,
        localRevision: meta.inventory.localRevision + 1,
      }),
    meta?.statistics &&
      db.statistics.put({
        ...meta.statistics,
        updatedAt: now,
        localRevision: meta.statistics.localRevision + 1,
      }),
    settings &&
      db.settings.put({
        ...settings,
        updatedAt: now,
        localRevision: settings.localRevision + 1,
      }),
  ]);

  void maybePushCloudSave('autosave');
}

/**
 * Loads persistent state on boot and wires `SaveManager` to real app lifecycle events: the 30s
 * autosave plus explicit triggers on pause, quit-to-menu, and tab/app close, per `spec.md`.
 */
export async function initSaveOrchestrator(): Promise<void> {
  await Promise.all([playerStore.load(), metaStore.load(), settingsStore.load()]);
  const settings = get(settingsStore);
  configureAdsService(settings?.adsRemoved ?? false);

  saveManager.startAutosave(persist);
  commandBridge.on('pause', () => void saveManager.save(persist));
  commandBridge.on('quit-to-menu', () => void saveManager.save(persist));
  window.addEventListener('beforeunload', () => void saveManager.save(persist));
}
