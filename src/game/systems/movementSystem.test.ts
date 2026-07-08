import { describe, expect, it } from 'vitest';
import { ComponentRegistry } from '$game/entities/componentRegistry';
import type { MovementComponent } from '$game/entities/components';
import { MovementSystem } from './movementSystem';

describe('MovementSystem', () => {
  it('applies velocity to position scaled by dt', () => {
    const movement = new ComponentRegistry<MovementComponent>();
    movement.set('ship', { velocityX: 100, velocityY: -50 });
    const positions = new Map([['ship', { x: 0, y: 0 }]]);

    new MovementSystem().update(500, movement, positions);

    expect(positions.get('ship')).toEqual({ x: 50, y: -25 });
  });

  it('ignores entities with no matching position', () => {
    const movement = new ComponentRegistry<MovementComponent>();
    movement.set('ghost', { velocityX: 10, velocityY: 10 });

    expect(() => new MovementSystem().update(16, movement, new Map())).not.toThrow();
  });
});
