import { get } from 'svelte/store';
import { loadGameConfig } from './configService';
import { playerStore } from '$app/stores/playerStore';
import { metaStore } from '$app/stores/metaStore';
import { canAffordNextLevel, costForLevel } from '$game/economy/costCurve';
import { resolveResearchStatModifiers } from './researchService';
import type { StatModifierPayload } from './gameBridge';
import type {
  ArtifactVaultConfig,
  CrewConfig,
  DroneConfig,
  HangarNodeConfig,
  WeaponUnlockConfig,
} from '$game/config/schemas';

/**
 * Reads/writes the `Inventory`/`Player` Dexie stores (via `playerStore`/`metaStore`) for every
 * Phase 4 meta-progression screen except Research (see `researchService.ts`, which has its own
 * prerequisite-graph rules) and Prestige (see `prestigeService.ts`). Pure spend affordability math
 * lives in `game/economy/costCurve.ts` — this module is just the Dexie-facing orchestration layer
 * plan.md asked for as `MetaProgressionService`.
 */

// ---- Hangar --------------------------------------------------------------

export async function getHangarNodes(): Promise<HangarNodeConfig[]> {
  const config = await loadGameConfig();
  return config.hangarNodes.all();
}

export function hangarLevel(nodeId: string): number {
  return get(playerStore)?.hangarLevels[nodeId] ?? 0;
}

export function hangarNextLevelCost(node: HangarNodeConfig): number | null {
  const level = hangarLevel(node.id);
  if (level >= node.maxLevel) return null;
  return costForLevel(node.baseCost, node.costGrowth, level);
}

/** Spends Credits to raise a Hangar node one level; returns whether the purchase succeeded. */
export async function purchaseHangarLevel(node: HangarNodeConfig): Promise<boolean> {
  const player = get(playerStore);
  if (!player) return false;
  const level = player.hangarLevels[node.id] ?? 0;
  if (!canAffordNextLevel(level, node.maxLevel, node.baseCost, node.costGrowth, player.credits)) {
    return false;
  }
  const cost = costForLevel(node.baseCost, node.costGrowth, level);
  const spent = await playerStore.spendCredits(cost);
  if (!spent) return false;
  await playerStore.update((c) => ({
    hangarLevels: { ...c.hangarLevels, [node.id]: level + 1 },
  }));
  return true;
}

/** Resolves every purchased Hangar level into the `statModifier` shape `start-run` expects. */
export async function resolveHangarStatModifiers(): Promise<StatModifierPayload[]> {
  const nodes = await getHangarNodes();
  const player = get(playerStore);
  if (!player) return [];
  return nodes
    .map((node) => {
      const level = player.hangarLevels[node.id] ?? 0;
      if (level <= 0) return null;
      return {
        stat: node.stat,
        modifierType: node.modifierType,
        amount: node.amountPerLevel * level,
      };
    })
    .filter((m): m is NonNullable<typeof m> => m !== null);
}

/** Combines Hangar + Research into the full set of permanent stat modifiers a run should start
 * with — the single call `App.svelte`'s `startRun` makes for `start-run`'s `metaStatModifiers`. */
export async function resolveMetaStatModifiers(): Promise<StatModifierPayload[]> {
  const [hangar, research] = await Promise.all([
    resolveHangarStatModifiers(),
    resolveResearchStatModifiers(),
  ]);
  return [...hangar, ...research];
}

// ---- Crew -----------------------------------------------------------------

export async function getCrewNodes(): Promise<CrewConfig[]> {
  const config = await loadGameConfig();
  return config.crew.all();
}

export function crewLevel(crewId: string): number {
  return get(playerStore)?.crewLevels[crewId] ?? 0;
}

export function crewNextLevelCost(crew: CrewConfig): number | null {
  const level = crewLevel(crew.id);
  if (level >= crew.maxLevel) return null;
  return costForLevel(crew.baseCost, crew.costGrowth, level);
}

/** Hires/promotes a Crew member one level, spending Credits; returns whether it succeeded. */
export async function purchaseCrewLevel(crew: CrewConfig): Promise<boolean> {
  const player = get(playerStore);
  if (!player) return false;
  const level = player.crewLevels[crew.id] ?? 0;
  if (!canAffordNextLevel(level, crew.maxLevel, crew.baseCost, crew.costGrowth, player.credits)) {
    return false;
  }
  const cost = costForLevel(crew.baseCost, crew.costGrowth, level);
  const spent = await playerStore.spendCredits(cost);
  if (!spent) return false;
  await playerStore.update((c) => ({ crewLevels: { ...c.crewLevels, [crew.id]: level + 1 } }));
  return true;
}

/** Sums purchased Crew levels into the flat idle Credits/Research-per-hour rates `idleRewards`
 * consumes. */
export async function resolveCrewIdleRates(): Promise<{
  creditsPerHour: number;
  researchPerHour: number;
}> {
  const nodes = await getCrewNodes();
  const player = get(playerStore);
  if (!player) return { creditsPerHour: 0, researchPerHour: 0 };
  let creditsPerHour = 0;
  let researchPerHour = 0;
  for (const crew of nodes) {
    const level = player.crewLevels[crew.id] ?? 0;
    if (level <= 0) continue;
    if (crew.effect === 'creditsPerHour') creditsPerHour += crew.amountPerLevel * level;
    else researchPerHour += crew.amountPerLevel * level;
  }
  return { creditsPerHour, researchPerHour };
}

// ---- Drone Bay --------------------------------------------------------------

export async function getDrones(): Promise<DroneConfig[]> {
  const config = await loadGameConfig();
  return config.drones.all();
}

export function isDroneOwned(droneId: string): boolean {
  return get(metaStore)?.inventory.ownedDroneIds.includes(droneId) ?? false;
}

/** One-time Credits purchase unlocking a Drone Bay drone; returns whether it succeeded. */
export async function purchaseDrone(drone: DroneConfig): Promise<boolean> {
  if (isDroneOwned(drone.id)) return false;
  const spent = await playerStore.spendCredits(drone.cost);
  if (!spent) return false;
  const meta = get(metaStore);
  if (!meta) return false;
  await metaStore.updateInventory({
    ownedDroneIds: [...meta.inventory.ownedDroneIds, drone.id],
  });
  return true;
}

/** Resolves every owned drone's companion `weaponId` for `start-run`'s `droneWeaponIds` payload. */
export async function resolveOwnedDroneWeaponIds(): Promise<string[]> {
  const drones = await getDrones();
  const meta = get(metaStore);
  if (!meta) return [];
  return drones.filter((d) => meta.inventory.ownedDroneIds.includes(d.id)).map((d) => d.weaponId);
}

// ---- Weapon Lab --------------------------------------------------------------

export async function getWeaponUnlocks(): Promise<WeaponUnlockConfig[]> {
  const config = await loadGameConfig();
  return config.weaponUnlocks.all();
}

export function isWeaponOwned(weaponId: string, unlocks: WeaponUnlockConfig[]): boolean {
  const unlock = unlocks.find((u) => u.id === weaponId);
  if (unlock?.defaultOwned) return true;
  return get(metaStore)?.inventory.ownedWeaponIds.includes(weaponId) ?? false;
}

/** One-time Credits purchase permanently unlocking a weapon for loadout selection. */
export async function purchaseWeapon(unlock: WeaponUnlockConfig): Promise<boolean> {
  if (unlock.defaultOwned) return false;
  if (get(metaStore)?.inventory.ownedWeaponIds.includes(unlock.id)) return false;
  const spent = await playerStore.spendCredits(unlock.cost);
  if (!spent) return false;
  const meta = get(metaStore);
  if (!meta) return false;
  await metaStore.updateInventory({
    ownedWeaponIds: [...meta.inventory.ownedWeaponIds, unlock.id],
  });
  return true;
}

/** Equips a weapon as the run's starting loadout weapon (single active slot in the current
 * gameplay model — see `GameScene.startRun`'s `loadoutWeaponId`). */
export async function equipWeapon(weaponId: string): Promise<void> {
  await metaStore.updateInventory({ equippedWeaponIds: [weaponId] });
}

// ---- Artifact Vault --------------------------------------------------------------

export async function getArtifactVaultConfig(): Promise<ArtifactVaultConfig> {
  const config = await loadGameConfig();
  return config.artifactVault.all()[0];
}

export function artifactVaultLevel(): number {
  return get(playerStore)?.artifactVaultLevel ?? 0;
}

export function artifactCapacity(config: ArtifactVaultConfig): number {
  return config.baseCapacity + config.capacityPerLevel * artifactVaultLevel();
}

export function artifactVaultNextLevelCost(config: ArtifactVaultConfig): number | null {
  const level = artifactVaultLevel();
  if (level >= config.maxLevel) return null;
  return costForLevel(config.baseCost, config.costGrowth, level);
}

/** Spends Credits to raise the Artifact Vault's equip-capacity level; returns whether it succeeded. */
export async function purchaseArtifactVaultLevel(config: ArtifactVaultConfig): Promise<boolean> {
  const player = get(playerStore);
  if (!player) return false;
  const level = player.artifactVaultLevel;
  if (
    !canAffordNextLevel(level, config.maxLevel, config.baseCost, config.costGrowth, player.credits)
  ) {
    return false;
  }
  const cost = costForLevel(config.baseCost, config.costGrowth, level);
  const spent = await playerStore.spendCredits(cost);
  if (!spent) return false;
  await playerStore.update(() => ({ artifactVaultLevel: level + 1 }));
  return true;
}

/** Equips an owned artifact if there's capacity left; returns whether it succeeded. */
export async function equipArtifact(artifactId: string, capacity: number): Promise<boolean> {
  const meta = get(metaStore);
  if (!meta) return false;
  if (!meta.ownedArtifactIds.includes(artifactId)) return false;
  if (meta.inventory.equippedArtifactIds.includes(artifactId)) return true;
  if (meta.inventory.equippedArtifactIds.length >= capacity) return false;
  await metaStore.updateInventory({
    equippedArtifactIds: [...meta.inventory.equippedArtifactIds, artifactId],
  });
  return true;
}

export async function unequipArtifact(artifactId: string): Promise<void> {
  const meta = get(metaStore);
  if (!meta) return;
  await metaStore.updateInventory({
    equippedArtifactIds: meta.inventory.equippedArtifactIds.filter((id) => id !== artifactId),
  });
}
