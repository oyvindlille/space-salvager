import { describe, expect, it } from 'vitest';
import { formatCurrency, formatDuration } from './formatters';

describe('formatCurrency', () => {
  it('formats small values as integers', () => {
    expect(formatCurrency(42)).toBe('42');
  });

  it('formats thousands', () => {
    expect(formatCurrency(1200)).toBe('1.2K');
  });

  it('formats millions without trailing zero', () => {
    expect(formatCurrency(3_000_000)).toBe('3M');
  });
});

describe('formatDuration', () => {
  it('formats sub-hour durations as m:ss', () => {
    expect(formatDuration(125_000)).toBe('2:05');
  });

  it('formats hour-plus durations', () => {
    expect(formatDuration(3_661_000)).toBe('1:01:01');
  });
});
