import { get } from 'svelte/store';
import { loadGameConfig } from './configService';
import { playerStore } from '$app/stores/playerStore';
import { canUnlockNode } from '$game/systems/researchTree';
import type { StatModifierPayload } from './gameBridge';
import type { ResearchNodeConfig } from '$game/config/schemas';

/**
 * `ResearchService`: the 12-branch research tree's Dexie-facing half. `canUnlockNode` (prereqs +
 * cost check) is pure and lives in `game/systems/researchTree.ts`; this module just supplies the
 * live Research-node content and Player state it needs, and performs the actual spend+unlock.
 */

export async function getResearchNodes(): Promise<ResearchNodeConfig[]> {
  const config = await loadGameConfig();
  return config.researchNodes.all();
}

export function unlockedResearchIds(): string[] {
  return get(playerStore)?.researchUnlockedIds ?? [];
}

export function isResearchUnlocked(nodeId: string): boolean {
  return unlockedResearchIds().includes(nodeId);
}

export function canUnlock(node: ResearchNodeConfig): boolean {
  const player = get(playerStore);
  if (!player) return false;
  return canUnlockNode(node, player.researchUnlockedIds, player.research);
}

/** Spends Research and unlocks a node; returns whether it succeeded. */
export async function unlock(node: ResearchNodeConfig): Promise<boolean> {
  if (!canUnlock(node)) return false;
  const spent = await playerStore.spendResearch(node.cost);
  if (!spent) return false;
  await playerStore.update((c) => ({
    researchUnlockedIds: [...c.researchUnlockedIds, node.id],
  }));
  return true;
}

/** Resolves every unlocked Research node's effect into the `statModifier` shape `start-run` expects. */
export async function resolveResearchStatModifiers(): Promise<StatModifierPayload[]> {
  const nodes = await getResearchNodes();
  const unlocked = unlockedResearchIds();
  return nodes
    .filter((n) => unlocked.includes(n.id))
    .map((n) => ({
      stat: n.effect.stat,
      modifierType: n.effect.modifierType,
      amount: n.effect.amount,
    }));
}
