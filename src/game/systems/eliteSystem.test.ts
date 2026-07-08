import { describe, expect, it } from 'vitest';
import { createRng } from '$game/utils/rng';
import { applyEliteAffix, rollIsElite } from './eliteSystem';

const affix = { healthMultiplier: 3, damageMultiplier: 2, scaleMultiplier: 1.6, xpMultiplier: 4 };

describe('eliteSystem', () => {
  it('never rolls elite at 0 chance', () => {
    const rng = createRng(1);
    for (let i = 0; i < 100; i++) expect(rollIsElite(rng, 0)).toBe(false);
  });

  it('always rolls elite at 1 chance', () => {
    const rng = createRng(1);
    for (let i = 0; i < 100; i++) expect(rollIsElite(rng, 1)).toBe(true);
  });

  it('rolls roughly at the configured chance over many samples', () => {
    const rng = createRng(42);
    let hits = 0;
    const samples = 5000;
    for (let i = 0; i < samples; i++) if (rollIsElite(rng, 0.2)) hits += 1;
    expect(hits / samples).toBeGreaterThan(0.15);
    expect(hits / samples).toBeLessThan(0.25);
  });

  it('applies affix multipliers to health/contactDamage/xpReward', () => {
    const result = applyEliteAffix({ health: 10, contactDamage: 5, xpReward: 2 }, affix);
    expect(result.health).toBe(30);
    expect(result.contactDamage).toBe(10);
    expect(result.xpReward).toBe(8);
  });
});
