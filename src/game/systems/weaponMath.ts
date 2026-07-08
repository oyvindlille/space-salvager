import type { Vec2 } from './inputSystem';

/** A targetable point with an id, decoupled from any Phaser GameObject so this stays unit-testable. */
export interface Target extends Vec2 {
  id: string;
}

/** Nearest candidate to `origin`, or `null` if `candidates` is empty. */
export function findNearest<T extends Target>(origin: Vec2, candidates: T[]): T | null {
  let nearest: T | null = null;
  let nearestDistance = Infinity;
  for (const candidate of candidates) {
    const distance = Math.hypot(candidate.x - origin.x, candidate.y - origin.y);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearest = candidate;
    }
  }
  return nearest;
}

/** All candidates within `radiusPx` of `origin`. */
export function findWithinRadius<T extends Target>(
  origin: Vec2,
  radiusPx: number,
  candidates: T[],
): T[] {
  return candidates.filter((c) => Math.hypot(c.x - origin.x, c.y - origin.y) <= radiusPx);
}

/**
 * All candidates within `rangePx` of `origin` and within `halfAngleDeg` either side of `headingRad`
 * (e.g. a flamethrower cone or a forward-facing beam).
 */
export function findWithinCone<T extends Target>(
  origin: Vec2,
  headingRad: number,
  halfAngleDeg: number,
  rangePx: number,
  candidates: T[],
): T[] {
  const halfAngleRad = (halfAngleDeg * Math.PI) / 180;
  return candidates.filter((c) => {
    const dx = c.x - origin.x;
    const dy = c.y - origin.y;
    const distance = Math.hypot(dx, dy);
    if (distance > rangePx) return false;
    if (distance === 0) return true;
    const angleTo = Math.atan2(dy, dx);
    const diff = Math.atan2(Math.sin(angleTo - headingRad), Math.cos(angleTo - headingRad));
    return Math.abs(diff) <= halfAngleRad;
  });
}

/**
 * Perpendicular distance from `point` to the line segment `from`→`to` — used for beam/orbital-blade
 * hit tests, which are a thin rectangle rather than a simple radius.
 */
export function distanceToSegment(point: Vec2, from: Vec2, to: Vec2): number {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSq = dx * dx + dy * dy;
  if (lengthSq === 0) return Math.hypot(point.x - from.x, point.y - from.y);

  const t = Math.max(
    0,
    Math.min(1, ((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSq),
  );
  const projX = from.x + t * dx;
  const projY = from.y + t * dy;
  return Math.hypot(point.x - projX, point.y - projY);
}

/** All candidates within `halfWidthPx` of the line segment `from`→`to`. */
export function findWithinSegment<T extends Target>(
  from: Vec2,
  to: Vec2,
  halfWidthPx: number,
  candidates: T[],
): T[] {
  return candidates.filter((c) => distanceToSegment(c, from, to) <= halfWidthPx);
}

/**
 * Greedily walks from `start`, jumping to the nearest not-yet-hit candidate within `chainRangePx` of
 * the current point, up to `maxJumps` times. Returns targets in hit order (Tesla Coil chain lightning).
 */
export function findChainTargets<T extends Target>(
  start: Vec2,
  candidates: T[],
  chainRangePx: number,
  maxJumps: number,
): T[] {
  const chain: T[] = [];
  const remaining = [...candidates];
  let current: Vec2 = start;

  while (chain.length < maxJumps && remaining.length > 0) {
    const next = findNearest(current, remaining);
    if (!next) break;
    const distance = Math.hypot(next.x - current.x, next.y - current.y);
    if (distance > chainRangePx) break;

    chain.push(next);
    remaining.splice(remaining.indexOf(next), 1);
    current = next;
  }

  return chain;
}

/** Position on a circle of `radiusPx` centered at `center`, at `angleRad`. */
export function computeOrbitPosition(center: Vec2, radiusPx: number, angleRad: number): Vec2 {
  return {
    x: center.x + Math.cos(angleRad) * radiusPx,
    y: center.y + Math.sin(angleRad) * radiusPx,
  };
}

/**
 * Steers `currentVelocity` toward `target` at `speed`, turning at most `turnRateRadPerSec * dtMs/1000`
 * radians this frame — homing missiles rather than instant-snap tracking.
 */
export function computeHomingVelocity(
  currentPosition: Vec2,
  currentVelocity: Vec2,
  target: Vec2,
  speed: number,
  turnRateRadPerSec: number,
  dtMs: number,
): Vec2 {
  const currentHeading = Math.atan2(currentVelocity.y, currentVelocity.x);
  const desiredHeading = Math.atan2(target.y - currentPosition.y, target.x - currentPosition.x);

  const diff = Math.atan2(
    Math.sin(desiredHeading - currentHeading),
    Math.cos(desiredHeading - currentHeading),
  );
  const maxTurn = turnRateRadPerSec * (dtMs / 1000);
  const clampedDiff = Math.max(-maxTurn, Math.min(maxTurn, diff));
  const newHeading = currentHeading + clampedDiff;

  return { x: Math.cos(newHeading) * speed, y: Math.sin(newHeading) * speed };
}
