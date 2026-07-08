import type { ResearchNodeConfig } from '$game/config/schemas';

/**
 * Pure eligibility check for unlocking a Research node: not already unlocked, every prerequisite
 * already unlocked, and enough Research currency available. `ResearchService.unlock` (Dexie-backed)
 * calls this before spending — kept separate so the rule itself is unit-testable without Dexie.
 */
export function canUnlockNode(
  node: ResearchNodeConfig,
  unlockedIds: readonly string[],
  availableResearch: number,
): boolean {
  if (unlockedIds.includes(node.id)) return false;
  if (availableResearch < node.cost) return false;
  return node.prerequisiteIds.every((id) => unlockedIds.includes(id));
}
