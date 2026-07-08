import { metaStore } from '$app/stores/metaStore';
import { playerStore } from '$app/stores/playerStore';
import type { PrestigeConfig } from '$game/config/schemas';
import { calculateSalvageTokens, canPrestige } from '$game/economy/prestigeFormula';
import { get } from 'svelte/store';
import { loadGameConfig } from './configService';
import { maybePushCloudSave } from './backendOrchestrator';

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

export interface PrestigePreview {
  salvageTokensAwarded: number;
  resets: string[];
  keeps: string[];
}

/** Live snapshot of what prestige would reset vs. keep — used by `PrestigeConfirmDialog`. */
export async function getPrestigePreview(): Promise<PrestigePreview | null> {
  const config = await getPrestigeConfig();
  const player = get(playerStore);
  if (!player || !canPrestige(config, player.sectorReached)) return null;

  const meta = get(metaStore);
  const ownedWeapons = meta?.inventory.ownedWeaponIds.length ?? 0;

  return {
    salvageTokensAwarded: calculateSalvageTokens(config, player.sectorReached),
    resets: [
      `Credits (${player.credits})`,
      ownedWeapons > 0 ? `Owned weapons (${ownedWeapons})` : 'Owned weapons',
      'Equipped starting weapon',
    ],
    keeps: [
      'Artifacts (owned + equipped)',
      `Research (${player.research} + ${player.researchUnlockedIds.length} unlocks)`,
      `Salvage Tokens (${player.salvageTokens} + award)`,
      'Hangar upgrades',
      'Crew levels',
      'Owned drones',
    ],
  };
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

  void maybePushCloudSave('prestige', true);
  return { salvageTokensAwarded };
}
