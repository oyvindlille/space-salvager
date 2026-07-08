import { describe, expect, it } from 'vitest';
import { ComponentRegistry } from './componentRegistry';

describe('ComponentRegistry', () => {
  it('stores and retrieves components by entity id', () => {
    const registry = new ComponentRegistry<{ value: number }>();
    registry.set('e1', { value: 1 });

    expect(registry.get('e1')).toEqual({ value: 1 });
    expect(registry.has('e1')).toBe(true);
  });

  it('returns undefined for unknown entities', () => {
    const registry = new ComponentRegistry<{ value: number }>();
    expect(registry.get('missing')).toBeUndefined();
    expect(registry.has('missing')).toBe(false);
  });

  it('removes components', () => {
    const registry = new ComponentRegistry<{ value: number }>();
    registry.set('e1', { value: 1 });
    registry.remove('e1');
    expect(registry.has('e1')).toBe(false);
  });

  it('clears all components', () => {
    const registry = new ComponentRegistry<{ value: number }>();
    registry.set('a', { value: 1 });
    registry.set('b', { value: 2 });
    registry.clear();
    expect(Array.from(registry.entries())).toEqual([]);
  });

  it('iterates all entries', () => {
    const registry = new ComponentRegistry<{ value: number }>();
    registry.set('a', { value: 1 });
    registry.set('b', { value: 2 });

    expect(Array.from(registry.entries())).toEqual([
      ['a', { value: 1 }],
      ['b', { value: 2 }],
    ]);
  });
});
