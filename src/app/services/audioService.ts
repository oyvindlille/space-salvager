import type { SettingsRecord } from '$game/save/schema';

/** Howler group gain stubs — real sound assets land in Phase 8; volumes persist now so Settings
 * sliders take effect immediately once audio is wired. */
const groups = {
  music: 1,
  effects: 1,
  ui: 1,
};

export function applyAudioVolumes(settings: SettingsRecord): void {
  groups.music = settings.musicVolume;
  groups.effects = settings.effectsVolume;
  groups.ui = settings.uiVolume;
}

export function getAudioGroupVolumes(): typeof groups {
  return { ...groups };
}
