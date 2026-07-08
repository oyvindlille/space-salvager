import { describe, expect, it } from 'vitest';
import { InputSystem } from './inputSystem';

describe('InputSystem', () => {
  const system = new InputSystem();

  it('returns zero velocity when there is no target', () => {
    expect(system.computeVelocity({ x: 0, y: 0 }, null, 200)).toEqual({ x: 0, y: 0 });
  });

  it('returns zero velocity within stopDistance of the target', () => {
    const velocity = system.computeVelocity({ x: 0, y: 0 }, { x: 1, y: 0 }, 200, 2);
    expect(velocity).toEqual({ x: 0, y: 0 });
  });

  it('moves directly toward the target at maxSpeed magnitude', () => {
    const velocity = system.computeVelocity({ x: 0, y: 0 }, { x: 100, y: 0 }, 200);
    expect(velocity.x).toBeCloseTo(200);
    expect(velocity.y).toBeCloseTo(0);
  });

  it('scales velocity components proportionally for diagonal targets', () => {
    const velocity = system.computeVelocity({ x: 0, y: 0 }, { x: 30, y: 40 }, 100);
    expect(Math.hypot(velocity.x, velocity.y)).toBeCloseTo(100);
    expect(velocity.x / velocity.y).toBeCloseTo(30 / 40);
  });
});
