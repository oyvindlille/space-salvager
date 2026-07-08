import { describe, expect, it } from 'vitest';
import { StatusEffectSystem } from './statusEffectSystem';

describe('StatusEffectSystem', () => {
  it('does not fire before the first tick interval elapses', () => {
    const system = new StatusEffectSystem();
    system.applyBurn('e1', 5, 400, 2000);
    expect(system.tick(300)).toEqual([]);
  });

  it('fires once per tick interval', () => {
    const system = new StatusEffectSystem();
    system.applyBurn('e1', 5, 400, 2000);
    system.tick(300);
    expect(system.tick(150)).toEqual([{ entityId: 'e1', damage: 5 }]);
  });

  it('fires multiple ticks when dt spans more than one interval', () => {
    const system = new StatusEffectSystem();
    system.applyBurn('e1', 5, 400, 2000);
    const fired = system.tick(950);
    expect(fired).toEqual([
      { entityId: 'e1', damage: 5 },
      { entityId: 'e1', damage: 5 },
    ]);
  });

  it('stops firing once duration expires', () => {
    const system = new StatusEffectSystem();
    system.applyBurn('e1', 5, 400, 500);
    system.tick(500);
    expect(system.tick(500)).toEqual([]);
  });

  it('refreshes duration and damage on reapplication rather than stacking', () => {
    const system = new StatusEffectSystem();
    system.applyBurn('e1', 5, 400, 500);
    system.tick(200);
    system.applyBurn('e1', 9, 400, 1000);
    const fired = system.tick(200);
    expect(fired).toEqual([{ entityId: 'e1', damage: 9 }]);
  });

  it('tracks independent burns per entity', () => {
    const system = new StatusEffectSystem();
    system.applyBurn('e1', 5, 400, 2000);
    system.applyBurn('e2', 3, 400, 2000);
    const fired = system.tick(400);
    expect(fired).toEqual(
      expect.arrayContaining([
        { entityId: 'e1', damage: 5 },
        { entityId: 'e2', damage: 3 },
      ]),
    );
  });

  it('clear removes the burn for that entity only', () => {
    const system = new StatusEffectSystem();
    system.applyBurn('e1', 5, 400, 2000);
    system.applyBurn('e2', 3, 400, 2000);
    system.clear('e1');
    expect(system.tick(400)).toEqual([{ entityId: 'e2', damage: 3 }]);
  });

  it('reset clears all burns', () => {
    const system = new StatusEffectSystem();
    system.applyBurn('e1', 5, 400, 2000);
    system.reset();
    expect(system.tick(400)).toEqual([]);
  });
});
