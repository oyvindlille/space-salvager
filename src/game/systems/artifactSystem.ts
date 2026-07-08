import type { ArtifactConfig } from '$game/config/schemas';
import type { PlayerStatKey, StatSheet } from './stats';

/**
 * Equips a run's artifacts by applying every `statModifier` effect onto the Stats model, exactly
 * like `GameScene.applyUpgrade` does for upgrades. `special`-kind artifact effects aren't used by
 * any current artifact content, so they're a documented no-op here rather than dead-code branches
 * duplicated from `GameScene.applySpecialEffect` — revisit once an artifact needs one.
 */
export function applyArtifactEffects(
  stats: StatSheet<PlayerStatKey>,
  artifacts: ArtifactConfig[],
): void {
  for (const artifact of artifacts) {
    for (const effect of artifact.effects) {
      if (effect.kind !== 'statModifier') continue;
      if (effect.modifierType === 'flat') {
        stats.addFlat(effect.stat, effect.amount);
      } else {
        stats.addPercent(effect.stat, effect.amount);
      }
    }
  }
}
