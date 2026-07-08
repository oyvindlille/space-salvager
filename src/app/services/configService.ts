import { fetchAndLoadConfigs } from '$game/config/loader';
import type { ConfigRegistries } from '$game/config/loader';

let cached: ConfigRegistries | undefined;
let inFlight: Promise<ConfigRegistries> | undefined;

/**
 * Fetches + validates the same `public/config/**` JSON `BootstrapScene` loads for Phaser, but for
 * the Svelte meta-progression pages (Hangar/Research/Drone Bay/Weapon Lab/Artifact Vault/Crew),
 * which need to read cost curves and content lists without a Phaser `Game` instance running.
 * Cached process-wide after the first successful load — content is static within a session.
 */
export async function loadGameConfig(): Promise<ConfigRegistries> {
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
