import { describe, expect, it } from 'vitest';
import { SAVE_VERSION } from '../schema';
import { migrateToLatest } from './index';

describe('migrateToLatest', () => {
  it('returns data unchanged when already at the latest version', () => {
    const data = { foo: 'bar' };
    expect(migrateToLatest(SAVE_VERSION, data)).toBe(data);
  });

  it('throws when a required migration step is missing', () => {
    expect(() => migrateToLatest(SAVE_VERSION - 1, {})).toThrow(/No migration registered/);
  });
});
