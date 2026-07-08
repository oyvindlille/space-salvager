import { describe, expect, it } from 'vitest';
import { createRng } from '$game/utils/rng';
import { WaveSystem } from './waveSystem';
import type { WaveConfig } from '$game/config/schemas';

const wave: WaveConfig = {
  id: 'wave_test',
  version: 1,
  durationMs: 1000,
  spawnIntervalMs: 100,
  enemyMix: [
    { enemyId: 'scout', weight: 3 },
    { enemyId: 'tank', weight: 1 },
  ],
  eliteChance: 0,
  bossTrigger: false,
  difficultyMultiplier: 1,
};

describe('WaveSystem', () => {
  it('does not spawn before the spawn interval elapses', () => {
    const system = new WaveSystem(wave);
    const rng = createRng(1);
    expect(system.tick(50, rng)).toBeNull();
  });

  it('spawns an enemy from the configured mix once the interval elapses', () => {
    const system = new WaveSystem(wave);
    const rng = createRng(1);
    const enemyId = system.tick(100, rng);
    expect(['scout', 'tank']).toContain(enemyId);
  });

  it('is complete once elapsed time reaches durationMs', () => {
    const system = new WaveSystem(wave);
    const rng = createRng(1);
    expect(system.isComplete).toBe(false);
    system.tick(1000, rng);
    expect(system.isComplete).toBe(true);
  });

  it('setWave resets elapsed/spawn timers', () => {
    const system = new WaveSystem(wave);
    const rng = createRng(1);
    system.tick(1000, rng);
    expect(system.isComplete).toBe(true);
    system.setWave(wave);
    expect(system.isComplete).toBe(false);
  });
});
