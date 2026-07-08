import { describe, expect, it } from 'vitest';
import { createRng } from '$game/utils/rng';
import {
  computeSpreadAngles,
  isPlayerInBossRange,
  pickPattern,
  resolveBossPattern,
  selectActivePhase,
} from './bossPatterns';
import type { BossConfig } from '$game/config/schemas';

const phases: BossConfig['phases'] = [
  { id: 'phase_1', hpThreshold: 1, patterns: ['projectile_spread'], patternDamage: 10 },
  {
    id: 'phase_2',
    hpThreshold: 0.6,
    patterns: ['projectile_spread', 'laser_sweep'],
    patternDamage: 12,
  },
  {
    id: 'phase_3',
    hpThreshold: 0.25,
    patterns: ['missile_barrage', 'laser_sweep'],
    patternDamage: 15,
  },
];

describe('selectActivePhase', () => {
  it('picks phase_1 at full hp', () => {
    expect(selectActivePhase(phases, 1).id).toBe('phase_1');
  });
  it('picks phase_2 mid hp', () => {
    expect(selectActivePhase(phases, 0.5).id).toBe('phase_2');
  });
  it('picks phase_3 at low hp', () => {
    expect(selectActivePhase(phases, 0.1).id).toBe('phase_3');
  });
});

describe('pickPattern', () => {
  it('always returns one of the phase patterns', () => {
    const rng = createRng(7);
    for (let i = 0; i < 20; i++) {
      expect(phases[1].patterns).toContain(pickPattern(rng, phases[1]));
    }
  });
});

describe('computeSpreadAngles', () => {
  it('returns just the base angle for count=1', () => {
    expect(computeSpreadAngles(0, 1, 0.5)).toEqual([0]);
  });
  it('fans symmetrically around the base angle', () => {
    const angles = computeSpreadAngles(0, 3, 0.2);
    expect(angles).toEqual([-0.2, 0, 0.2]);
  });
});

describe('isPlayerInBossRange', () => {
  it('is true within range, false outside', () => {
    expect(isPlayerInBossRange({ x: 0, y: 0 }, { x: 100, y: 0 }, 150)).toBe(true);
    expect(isPlayerInBossRange({ x: 0, y: 0 }, { x: 200, y: 0 }, 150)).toBe(false);
  });
});

describe('resolveBossPattern', () => {
  const bossPos = { x: 0, y: 0 };
  const playerPos = { x: 100, y: 0 };

  it('resolves laser_sweep to a hit/miss based on range', () => {
    const hit = resolveBossPattern('laser_sweep', bossPos, playerPos, 150);
    expect(hit).toEqual({ kind: 'laser', hit: true });
    const miss = resolveBossPattern('laser_sweep', bossPos, playerPos, 50);
    expect(miss).toEqual({ kind: 'laser', hit: false });
  });

  it('resolves projectile_spread to a fan of angles', () => {
    const result = resolveBossPattern('projectile_spread', bossPos, playerPos, 300);
    expect(result.kind).toBe('spread');
    expect((result as { angles: number[] }).angles).toHaveLength(5);
  });

  it('resolves missile_barrage to a smaller fan of angles', () => {
    const result = resolveBossPattern('missile_barrage', bossPos, playerPos, 300);
    expect(result.kind).toBe('missiles');
    expect((result as { angles: number[] }).angles).toHaveLength(3);
  });
});
