import { fetchAndLoadConfigs } from '$game/config/loader';
import type { ConfigRegistries } from '$game/config/loader';

let cached: ConfigRegistries | undefined;
let inFlight: Promise<ConfigRegistries> | undefined;

export interface LoadGameConfigOptions {
  /** Bypass the process-wide cache — used when remote config patches need a fresh bundled base. */
  forceReload?: boolean;
}

/**
 * Fetches + validates the same `public/config/**` JSON `BootstrapScene` loads for Phaser, but for
 * the Svelte meta-progression pages (Hangar/Research/Drone Bay/Weapon Lab/Artifact Vault/Crew),
 * which need to read cost curves and content lists without a Phaser `Game` instance running.
 * Cached process-wide after the first successful load — content is static within a session unless
 * `forceReload` is passed (Phase 7 remote config applies patches on top of a fresh load).
 */
export async function loadGameConfig(options?: LoadGameConfigOptions): Promise<ConfigRegistries> {
  if (options?.forceReload) {
    cached = undefined;
    inFlight = undefined;
  }
  if (cached) return cached;
  if (!inFlight) {
    inFlight = fetchAndLoadConfigs()
      .then((registries) => {
        cached = registries;
        return registries;
      })
      .finally(() => {
        inFlight = undefined;
      });
  }
  return inFlight;
}
