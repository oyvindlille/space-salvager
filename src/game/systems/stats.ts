/** The full set of player stats per `spec.md` § Player Stats. */
export const PLAYER_STAT_KEYS = [
  'health',
  'shield',
  'armor',
  'movementSpeed',
  'pickupRadius',
  'criticalChance',
  'criticalDamage',
  'fireRate',
  'projectileSpeed',
  'projectileSize',
  'luck',
  'xpGain',
  'creditGain',
  'salvageMultiplier',
] as const;

export type PlayerStatKey = (typeof PLAYER_STAT_KEYS)[number];

/**
 * A single stat with additive (flat) and multiplicative (percent) modifier layers.
 * finalStat = (base + sum(flat)) * product(1 + percent) — per `spec.md`'s stats model.
 */
export class Stat {
  private flatModifiers: number[] = [];
  private percentModifiers: number[] = [];

  constructor(private readonly base: number) {}

  addFlat(amount: number): void {
    this.flatModifiers.push(amount);
  }

  addPercent(amount: number): void {
    this.percentModifiers.push(amount);
  }

  clearModifiers(): void {
    this.flatModifiers = [];
    this.percentModifiers = [];
  }

  get value(): number {
    const flatSum = this.flatModifiers.reduce((sum, flat) => sum + flat, this.base);
    const percentProduct = this.percentModifiers.reduce((product, pct) => product * (1 + pct), 1);
    return flatSum * percentProduct;
  }
}

/** A named collection of `Stat`s, keyed by a fixed set of stat keys (e.g. `PlayerStatKey`). */
export class StatSheet<K extends string> {
  private readonly stats: Map<K, Stat>;

  constructor(base: Record<K, number>) {
    this.stats = new Map(
      Object.entries(base).map(([key, value]) => [key as K, new Stat(value as number)]),
    );
  }

  get(key: K): number {
    return this.getStat(key).value;
  }

  addFlat(key: K, amount: number): void {
    this.getStat(key).addFlat(amount);
  }

  addPercent(key: K, amount: number): void {
    this.getStat(key).addPercent(amount);
  }

  clearModifiers(key: K): void {
    this.getStat(key).clearModifiers();
  }

  private getStat(key: K): Stat {
    const stat = this.stats.get(key);
    if (!stat) {
      throw new Error(`Unknown stat key: ${key}`);
    }
    return stat;
  }
}

export function createPlayerStatSheet(
  base: Record<PlayerStatKey, number>,
): StatSheet<PlayerStatKey> {
  return new StatSheet(base);
}
