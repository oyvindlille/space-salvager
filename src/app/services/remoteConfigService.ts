import type { ConfigRegistries } from '$game/config/loader';

/** Keys that remote config is allowed to shallow-merge over bundled JSON. */
export type RemoteConfigDomain = 'economy' | 'difficultyScaling' | 'idle' | 'prestige';

export type RemoteConfigPatch = Partial<{
  [K in RemoteConfigDomain]: Record<string, Partial<{ id: string } & Record<string, unknown>>>;
}>;

/**
 * Shallow-merges remote overrides into already-loaded registries. Only patches existing ids —
 * remote config cannot introduce new content entries, only tune numbers on authored rows.
 */
export function applyRemoteConfigPatch(
  registries: ConfigRegistries,
  patch: RemoteConfigPatch,
): void {
  if (patch.economy) {
    for (const [id, overrides] of Object.entries(patch.economy)) {
      registries.economy.patch(id, overrides);
    }
  }
  if (patch.difficultyScaling) {
    for (const [id, overrides] of Object.entries(patch.difficultyScaling)) {
      registries.difficultyScaling.patch(id, overrides);
    }
  }
  if (patch.idle) {
    for (const [id, overrides] of Object.entries(patch.idle)) {
      registries.idle.patch(id, overrides);
    }
  }
  if (patch.prestige) {
    for (const [id, overrides] of Object.entries(patch.prestige)) {
      registries.prestige.patch(id, overrides);
    }
  }
}

export function parseRemoteConfigRows(rows: { key: string; value: unknown }[]): RemoteConfigPatch {
  const patch: RemoteConfigPatch = {};
  for (const row of rows) {
    if (
      row.key === 'economy' ||
      row.key === 'difficultyScaling' ||
      row.key === 'idle' ||
      row.key === 'prestige'
    ) {
      if (row.value && typeof row.value === 'object') {
        patch[row.key] = row.value as RemoteConfigPatch[typeof row.key];
      }
    }
  }
  return patch;
}
