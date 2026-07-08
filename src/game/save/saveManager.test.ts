import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AUTOSAVE_INTERVAL_MS, SaveManager } from './saveManager';

describe('SaveManager', () => {
  let manager: SaveManager;

  beforeEach(() => {
    manager = new SaveManager();
  });

  afterEach(() => {
    manager.stopAutosave();
    vi.useRealTimers();
  });

  it('runs the persist function', async () => {
    const persist = vi.fn();
    await manager.save(persist);
    expect(persist).toHaveBeenCalledTimes(1);
  });

  it('coalesces a save requested while one is already in flight', async () => {
    let resolveFirst!: () => void;
    const persist = vi
      .fn()
      .mockImplementationOnce(() => new Promise<void>((resolve) => (resolveFirst = resolve)))
      .mockImplementation(() => Promise.resolve());

    const first = manager.save(persist);
    const second = manager.save(persist); // arrives while `first` is in flight
    const third = manager.save(persist); // also coalesces into the same pending follow-up

    resolveFirst();
    await Promise.all([first, second, third]);

    // one call for the in-flight save, one coalesced follow-up — not three.
    expect(persist).toHaveBeenCalledTimes(2);
  });

  it('autosaves on the configured interval', async () => {
    vi.useFakeTimers();
    const persist = vi.fn();
    manager.startAutosave(persist);

    await vi.advanceTimersByTimeAsync(AUTOSAVE_INTERVAL_MS * 2);

    expect(persist).toHaveBeenCalledTimes(2);
  });

  it('stopAutosave prevents further ticks', async () => {
    vi.useFakeTimers();
    const persist = vi.fn();
    manager.startAutosave(persist);
    manager.stopAutosave();

    await vi.advanceTimersByTimeAsync(AUTOSAVE_INTERVAL_MS * 3);

    expect(persist).not.toHaveBeenCalled();
  });
});
