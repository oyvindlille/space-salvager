import { writable } from 'svelte/store';

export interface PurchaseConfirmRequest {
  title: string;
  message: string;
  costLabel: string;
  onConfirm: () => void | Promise<void>;
}

/** Credits cost at or above this threshold triggers a confirm dialog before spending. */
export const PURCHASE_CONFIRM_THRESHOLD = 200;

function createPurchaseConfirmStore() {
  const { subscribe, set } = writable<PurchaseConfirmRequest | null>(null);

  function request(req: PurchaseConfirmRequest): void {
    set(req);
  }

  function clear(): void {
    set(null);
  }

  /** Runs `action` immediately for small buys; shows confirm dialog first for large ones. */
  function maybeConfirm(
    cost: number,
    details: Omit<PurchaseConfirmRequest, 'onConfirm'>,
    action: () => void | Promise<void>,
  ): void {
    if (cost < PURCHASE_CONFIRM_THRESHOLD) {
      void action();
      return;
    }
    request({ ...details, onConfirm: action });
  }

  return { subscribe, request, clear, maybeConfirm };
}

export const purchaseConfirmStore = createPurchaseConfirmStore();
