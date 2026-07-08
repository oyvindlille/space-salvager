import type { BossConfig } from '$game/config/schemas';
import type { Vec2 } from './inputSystem';
import { rngInt, type Rng } from '$game/utils/rng';

type BossPhase = BossConfig['phases'][number];

/**
 * Picks the phase active at `hpFraction` (0..1): phases are evaluated ascending by `hpThreshold`,
 * and the first one whose threshold is still >= the current hp fraction wins — e.g. thresholds
 * [0.25, 0.6, 1] mean phase_3 (0.25) is active once hp drops to/under 25%, phase_2 from 60% down to
 * just above 25%, and phase_1 above that.
 */
export function selectActivePhase(phases: BossPhase[], hpFraction: number): BossPhase {
  const ascending = [...phases].sort((a, b) => a.hpThreshold - b.hpThreshold);
  for (const phase of ascending) {
    if (hpFraction <= phase.hpThreshold) return phase;
  }
  return ascending[ascending.length - 1];
}

/** Picks one pattern id at random (seeded) from the active phase's pattern list. */
export function pickPattern(rng: Rng, phase: BossPhase): string {
  const index = rngInt(rng, 0, phase.patterns.length - 1);
  return phase.patterns[index];
}

/** N angles fanned evenly around `baseAngleRad`, `spreadRad` apart — used by `projectile_spread`. */
export function computeSpreadAngles(
  baseAngleRad: number,
  count: number,
  spreadRad: number,
): number[] {
  if (count <= 1) return [baseAngleRad];
  return Array.from({ length: count }, (_, i) => baseAngleRad + (i - (count - 1) / 2) * spreadRad);
}

/** `laser_sweep` is a guaranteed hit whenever the player is within the boss's attack range. */
export function isPlayerInBossRange(bossPos: Vec2, playerPos: Vec2, rangePx: number): boolean {
  return Math.hypot(playerPos.x - bossPos.x, playerPos.y - bossPos.y) <= rangePx;
}

export type BossPatternId = 'projectile_spread' | 'laser_sweep' | 'missile_barrage';

export interface SpreadShotResolution {
  kind: 'spread';
  angles: number[];
}
export interface LaserSweepResolution {
  kind: 'laser';
  hit: boolean;
}
export interface MissileBarrageResolution {
  kind: 'missiles';
  angles: number[];
}

export type PatternResolution =
  SpreadShotResolution | LaserSweepResolution | MissileBarrageResolution;

const SPREAD_PROJECTILE_COUNT = 5;
const SPREAD_ANGLE_RAD = 0.35;
const MISSILE_BARRAGE_COUNT = 3;
const MISSILE_SPREAD_RAD = 0.5;

/** Resolves a pattern id into the geometry `GameScene` needs to actually spawn effects. */
export function resolveBossPattern(
  patternId: string,
  bossPos: Vec2,
  playerPos: Vec2,
  attackRangePx: number,
): PatternResolution {
  const baseAngle = Math.atan2(playerPos.y - bossPos.y, playerPos.x - bossPos.x);
  switch (patternId as BossPatternId) {
    case 'laser_sweep':
      return { kind: 'laser', hit: isPlayerInBossRange(bossPos, playerPos, attackRangePx) };
    case 'missile_barrage':
      return {
        kind: 'missiles',
        angles: computeSpreadAngles(baseAngle, MISSILE_BARRAGE_COUNT, MISSILE_SPREAD_RAD),
      };
    case 'projectile_spread':
    default:
      return {
        kind: 'spread',
        angles: computeSpreadAngles(baseAngle, SPREAD_PROJECTILE_COUNT, SPREAD_ANGLE_RAD),
      };
  }
}
