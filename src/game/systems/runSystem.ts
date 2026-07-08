export interface RunStats {
  durationMs: number;
  waveReached: number;
  kills: number;
  damageDone: number;
}

/** Tracks the running totals for the current run; `finalize` reads them out at death/victory. */
export class RunSystem {
  private startedAt = 0;
  kills = 0;
  damageDone = 0;
  waveReached = 1;

  start(now: number): void {
    this.startedAt = now;
    this.kills = 0;
    this.damageDone = 0;
    this.waveReached = 1;
  }

  recordKill(): void {
    this.kills += 1;
  }

  recordDamage(amount: number): void {
    this.damageDone += amount;
  }

  setWave(wave: number): void {
    this.waveReached = wave;
  }

  finalize(now: number): RunStats {
    return {
      durationMs: now - this.startedAt,
      waveReached: this.waveReached,
      kills: this.kills,
      damageDone: this.damageDone,
    };
  }
}
