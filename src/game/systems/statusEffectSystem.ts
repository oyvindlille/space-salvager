interface BurnInstance {
  entityId: string;
  damagePerTick: number;
  tickMs: number;
  remainingMs: number;
  msSinceLastTick: number;
}

export interface BurnTick {
  entityId: string;
  damage: number;
}

/**
 * Shared damage-over-time tracker for status effects (currently just burn, per Flamethrower) so
 * future effects (slow, chain-shock) don't each reinvent their own timer bookkeeping.
 */
export class StatusEffectSystem {
  private burns: BurnInstance[] = [];

  /** Applies/refreshes a burn on `entityId` — refreshes duration rather than stacking indefinitely. */
  applyBurn(entityId: string, damagePerTick: number, tickMs: number, durationMs: number): void {
    const existing = this.burns.find((b) => b.entityId === entityId);
    if (existing) {
      existing.damagePerTick = damagePerTick;
      existing.tickMs = tickMs;
      existing.remainingMs = durationMs;
      return;
    }
    this.burns.push({
      entityId,
      damagePerTick,
      tickMs,
      remainingMs: durationMs,
      msSinceLastTick: 0,
    });
  }

  /** Advances all burns by `dt`; returns one entry per tick that fired this frame. */
  tick(dt: number): BurnTick[] {
    const fired: BurnTick[] = [];
    this.burns = this.burns.filter((burn) => {
      burn.remainingMs -= dt;
      burn.msSinceLastTick += dt;
      while (burn.msSinceLastTick >= burn.tickMs && burn.remainingMs > -burn.tickMs) {
        burn.msSinceLastTick -= burn.tickMs;
        fired.push({ entityId: burn.entityId, damage: burn.damagePerTick });
      }
      return burn.remainingMs > 0;
    });
    return fired;
  }

  /** Clears any burn on `entityId` — called when an entity dies so a stale timer can't outlive it. */
  clear(entityId: string): void {
    this.burns = this.burns.filter((b) => b.entityId !== entityId);
  }

  reset(): void {
    this.burns = [];
  }
}
