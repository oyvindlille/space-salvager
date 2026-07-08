import { get } from 'svelte/store';
import { describe, expect, it, vi } from 'vitest';
import { PURCHASE_CONFIRM_THRESHOLD, purchaseConfirmStore } from './purchaseConfirmStore';

describe('purchaseConfirmStore', () => {
  it('runs small purchases immediately without opening dialog', () => {
    const action = vi.fn();
    purchaseConfirmStore.maybeConfirm(
      PURCHASE_CONFIRM_THRESHOLD - 1,
      { title: 'Test', message: 'msg', costLabel: '99 cr' },
      action,
    );
    expect(action).toHaveBeenCalledOnce();
    expect(get(purchaseConfirmStore)).toBeNull();
  });

  it('queues large purchases for confirmation', () => {
    const action = vi.fn();
    purchaseConfirmStore.maybeConfirm(
      PURCHASE_CONFIRM_THRESHOLD,
      { title: 'Big Buy', message: 'msg', costLabel: '200 cr' },
      action,
    );
    expect(action).not.toHaveBeenCalled();
    expect(get(purchaseConfirmStore)?.title).toBe('Big Buy');
    purchaseConfirmStore.clear();
  });
});
