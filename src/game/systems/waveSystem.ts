import type { WaveConfig } from '$game/config/schemas';
import { weightedPick, type Rng } from '$game/utils/rng';

/** Decides wave spawn timing/enemy mix picks — pure aside from the injected `Rng`, so distribution is testable. */
export class WaveSystem {
  private elapsedMs = 0;
  private sinceLastSpawnMs = 0;

  constructor(private wave: WaveConfig) {}

  setWave(wave: WaveConfig): void {
    this.wave = wave;
    this.elapsedMs = 0;
    this.sinceLastSpawnMs = 0;
  }

  get isComplete(): boolean {
    return this.elapsedMs >= this.wave.durationMs;
  }

  /** Advances the clock; returns an enemyId to spawn if this tick crossed a spawn interval. */
  tick(dt: number, rng: Rng): string | null {
    this.elapsedMs += dt;
    this.sinceLastSpawnMs += dt;
    if (this.sinceLastSpawnMs < this.wave.spawnIntervalMs) return null;

    this.sinceLastSpawnMs -= this.wave.spawnIntervalMs;
    const weights = this.wave.enemyMix.map((entry) => entry.weight);
    const index = weightedPick(rng, weights);
    return this.wave.enemyMix[index].enemyId;
  }
}
