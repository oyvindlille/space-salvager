import type { PlayerStatKey, StatSheet } from './stats';

/** A single stat modifier — the shape shared by `HangarNodeConfig`, `ResearchNodeConfig.effect`,
 * and upgrade/artifact `statModifier` effects. */
export interface StatModifierEffect {
  stat: PlayerStatKey;
  modifierType: 'flat' | 'percent';
  amount: number;
}

/**
 * Applies permanent meta-progression stat modifiers (purchased Hangar node levels, unlocked
 * Research nodes) onto a fresh run's Stats model — the same mechanism `applyArtifactEffects` uses
 * for artifacts, so Hangar/Research/Artifacts all stack via the same additive/percent layers.
 */
export function applyStatModifierEffects(
  stats: StatSheet<PlayerStatKey>,
  effects: StatModifierEffect[],
): void {
  for (const effect of effects) {
    if (effect.modifierType === 'flat') {
      stats.addFlat(effect.stat, effect.amount);
    } else {
      stats.addPercent(effect.stat, effect.amount);
    }
  }
}
