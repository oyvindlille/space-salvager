import { getPurchaseService } from '$app/services/purchaseService';
import type { RestorePurchasesResult } from '$app/stores/restorePurchasesStore';

/**
 * Restores IAP entitlements from the platform store. Phase 6 uses a mock purchase backend on web;
 * Capacitor StoreKit / Play Billing replaces `purchaseService` in native builds.
 */
export async function restorePurchases(): Promise<RestorePurchasesResult> {
  try {
    const { restoredCount } = await getPurchaseService().restore();
    if (restoredCount > 0) {
      return { status: 'success', restoredCount };
    }
    return { status: 'nothing' };
  } catch {
    return { status: 'error', message: 'Could not restore purchases. Try again later.' };
  }
}
