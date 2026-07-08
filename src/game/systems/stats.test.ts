import { describe, expect, it } from 'vitest';
import { Stat, StatSheet } from './stats';

describe('Stat', () => {
  it('returns the base value with no modifiers', () => {
    expect(new Stat(10).value).toBe(10);
  });

  it('applies flat modifiers additively', () => {
    const stat = new Stat(10);
    stat.addFlat(5);
    stat.addFlat(-2);
    expect(stat.value).toBe(13);
  });

  it('applies percent modifiers multiplicatively on top of the flat sum', () => {
    const stat = new Stat(10);
    stat.addFlat(10); // flat sum = 20
    stat.addPercent(0.1);
    stat.addPercent(0.2);
    // 20 * (1 + 0.1) * (1 + 0.2) = 26.4
    expect(stat.value).toBeCloseTo(26.4);
  });

  it('clearModifiers resets to base', () => {
    const stat = new Stat(5);
    stat.addFlat(100);
    stat.addPercent(2);
    stat.clearModifiers();
    expect(stat.value).toBe(5);
  });
});

describe('StatSheet', () => {
  it('tracks independent stats by key', () => {
    const sheet = new StatSheet({ health: 100, fireRate: 1 });
    sheet.addFlat('health', 20);
    sheet.addPercent('fireRate', 0.5);

    expect(sheet.get('health')).toBe(120);
    expect(sheet.get('fireRate')).toBeCloseTo(1.5);
  });

  it('throws on an unknown stat key', () => {
    const sheet = new StatSheet<'health'>({ health: 100 });
    expect(() => sheet.get('missing' as 'health')).toThrow('Unknown stat key: missing');
  });
});
