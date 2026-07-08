import type { RestorePurchasesResult } from '$app/stores/restorePurchasesStore';

/**
 * Restores IAP entitlements from the platform store. Phase 6 will back this with the Capacitor
 * IAP plugin; web/dev builds return a deterministic stub so Settings can exercise the result dialog.
 */
export async function restorePurchases(): Promise<RestorePurchasesResult> {
  // Phase 6: call purchaseService.restore() and map platform receipts to local entitlements.
  return { status: 'nothing' };
}
