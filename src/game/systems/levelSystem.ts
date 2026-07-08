/** XP required to go from `level` to `level + 1`. Placeholder tuning curve — revisit in Phase 3/4 balancing. */
export function xpToNextLevel(level: number): number {
  return Math.round(20 * Math.pow(1.18, level - 1));
}

/** Accumulates XP against `xpToNextLevel` and reports how many level-ups a gain triggered. */
export class LevelSystem {
  level = 1;
  xp = 0;

  get xpToNext(): number {
    return xpToNextLevel(this.level);
  }

  reset(): void {
    this.level = 1;
    this.xp = 0;
  }

  /** Returns the number of level-ups this gain triggered (usually 0 or 1, but handles multi-level jumps). */
  addXp(amount: number): number {
    this.xp += amount;
    let levelUps = 0;
    while (this.xp >= this.xpToNext) {
      this.xp -= this.xpToNext;
      this.level += 1;
      levelUps += 1;
    }
    return levelUps;
  }
}
