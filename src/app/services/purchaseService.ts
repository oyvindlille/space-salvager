export const IAP_PRODUCT_IDS = [
  'remove_ads',
  'starter_pack',
  'credit_pack_small',
  'credit_pack_large',
  'skin_nebula',
  'season_pass',
] as const;

export type IapProductId = (typeof IAP_PRODUCT_IDS)[number];

export type PurchaseOutcome = 'success' | 'cancelled' | 'error';

export interface PurchaseService {
  purchase(productId: IapProductId): Promise<PurchaseOutcome>;
  restore(): Promise<{ restoredCount: number }>;
  getLocalizedPrice(productId: IapProductId): Promise<string | null>;
}

/** Dev/web stub — Capacitor StoreKit / Play Billing replaces this in native builds. */
export function createMockPurchaseService(): PurchaseService {
  return {
    async purchase() {
      await delay(200);
      return 'success';
    },

    async restore() {
      await delay(200);
      return { restoredCount: 0 };
    },

    async getLocalizedPrice() {
      return null;
    },
  };
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

let activeService: PurchaseService = createMockPurchaseService();

export function getPurchaseService(): PurchaseService {
  return activeService;
}

export function setPurchaseService(service: PurchaseService): void {
  activeService = service;
}
