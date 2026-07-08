import { get } from 'svelte/store';
import { loadGameConfig } from './configService';
import { playerStore } from '$app/stores/playerStore';
import { metaStore } from '$app/stores/metaStore';
import { canPrestige, calculateSalvageTokens } from '$game/economy/prestigeFormula';
import type { PrestigeConfig } from '$game/config/schemas';

export async function getPrestigeConfig(): Promise<PrestigeConfig> {
  const config = await loadGameConfig();
  return config.prestige.all()[0];
}

/** Whether the player has cleared enough sectors to prestige (`PrestigeConfig.minSectorToPrestige`,
 * "unlocked after clearing Sector 5" per spec.md). */
export function canPlayerPrestige(config: PrestigeConfig): boolean {
  const player = get(playerStore);
  if (!player) return false;
  return canPrestige(config, player.sectorReached);
}

export interface PrestigeResult {
  salvageTokensAwarded: number;
}

/**
 * Runs a full prestige cycle: resets Weapons/Credits/run-upgrades, preserves Artifacts/Research/
 * Salvage Tokens, and grants new Salvage Tokens by `calculateSalvageTokens`. Hangar levels and
 * Crew levels are NOT reset — spec.md only lists Weapons/Credits/run-upgrades as reset and
 * Artifacts/Research/Salvage Tokens as kept; Hangar/Crew aren't mentioned either way, and treating
 * them as permanent (like Research) rather than run-scoped (like Credits/Weapons) is consistent
 * with them being Credits sinks bought outside of a run, not part of a run's loadout — revisit if
 * that reading turns out wrong once Phase 5's Base UI makes the distinction more visible to players.
 */
export async function prestige(): Promise<PrestigeResult | null> {
  const config = await getPrestigeConfig();
  if (!canPlayerPrestige(config)) return null;

  const player = get(playerStore);
  if (!player) return null;

  const salvageTokensAwarded = calculateSalvageTokens(config, player.sectorReached);

  // "Prestige unlocks new sectors" (spec.md): every authored `SectorConfig` becomes unlocked, since
  // sector *selection* isn't consumed by gameplay yet (single-sector content, per plan.md's Phase 3
  // note) — `unlockedSectors` is forward-looking data for when sector selection lands, not yet read
  // by `WaveSystem`/`GameScene`.
  const allRegistries = await loadGameConfig();
  const allSectorOrders = allRegistries.sectors.all().map((s) => s.order);
  const unlockedSectors = Array.from(new Set([...player.unlockedSectors, ...allSectorOrders])).sort(
    (a, b) => a - b,
  );

  await playerStore.update((c) => ({
    credits: 0,
    salvageTokens: c.salvageTokens + salvageTokensAwarded,
    sectorReached: 1,
    unlockedSectors,
    // Artifacts/Research/Salvage Tokens preserved: researchUnlockedIds/research untouched here.
  }));

  // Weapons + run-upgrade-derived loadout state reset: re-seed Inventory's weapon
  // ownership/equip back to just the starter weapon, but keep owned artifacts/drones (those are
  // permanent unlocks, not "run upgrades"). Equipped artifacts are preserved since Artifacts are
  // explicitly kept per spec.md.
  const meta = get(metaStore);
  if (meta) {
    // Starter weapon ids are resolved via `weaponUnlocks[].defaultOwned` at run-loadout time, not
    // stored in Inventory, so clearing owned/equipped weapon ids here is enough to fall back to them.
    await metaStore.updateInventory({
      ownedWeaponIds: [],
      equippedWeaponIds: [],
    });
  }

  return { salvageTokensAwarded };
}
