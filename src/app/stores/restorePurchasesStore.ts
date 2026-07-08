import { writable } from 'svelte/store';

export type RestorePurchasesResult =
  | { status: 'success'; restoredCount: number }
  | { status: 'nothing' }
  | { status: 'error'; message: string };

function createRestorePurchasesStore() {
  const { subscribe, set } = writable<RestorePurchasesResult | null>(null);

  function show(result: RestorePurchasesResult): void {
    set(result);
  }

  function clear(): void {
    set(null);
  }

  return { subscribe, show, clear };
}

export const restorePurchasesStore = createRestorePurchasesStore();
