import { describe, expect, it } from 'vitest';
import { ConfigRegistry } from './registry';

describe('ConfigRegistry', () => {
  it('stores and retrieves entries by id', () => {
    const registry = new ConfigRegistry<{ id: string; value: number }>();
    registry.load([{ id: 'a', value: 1 }]);

    expect(registry.get('a')).toEqual({ id: 'a', value: 1 });
  });

  it('throws on unknown id', () => {
    const registry = new ConfigRegistry<{ id: string }>();
    expect(() => registry.get('missing')).toThrow('Config entry not found: missing');
  });
});
