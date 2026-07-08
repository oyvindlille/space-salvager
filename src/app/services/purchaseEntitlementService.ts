import { configureAdsService } from '$app/services/adsService';
import { getPurchaseService, type IapProductId } from '$app/services/purchaseService';
import { metaStore } from '$app/stores/metaStore';
import { playerStore } from '$app/stores/playerStore';
import { settingsStore } from '$app/stores/settingsStore';
import { get } from 'svelte/store';

export interface ShopProduct {
  id: IapProductId;
  title: string;
  description: string;
  priceLabel: string;
  consumable: boolean;
}

export const SHOP_PRODUCTS: ShopProduct[] = [
  {
    id: 'remove_ads',
    title: 'Remove Ads',
    description: 'Play without interruptions. Auto-grants all rewarded bonuses.',
    priceLabel: '$4.99',
    consumable: false,
  },
  {
    id: 'starter_pack',
    title: 'Starter Pack',
    description: '5,000 Credits + Nebula Finish skin.',
    priceLabel: '$2.99',
    consumable: false,
  },
  {
    id: 'credit_pack_small',
    title: 'Credit Pack (Small)',
    description: '2,500 Credits — convenience only.',
    priceLabel: '$0.99',
    consumable: true,
  },
  {
    id: 'credit_pack_large',
    title: 'Credit Pack (Large)',
    description: '12,000 Credits — convenience only.',
    priceLabel: '$3.99',
    consumable: true,
  },
  {
    id: 'skin_nebula',
    title: 'Nebula Finish',
    description: 'Cosmetic ship hull — no stat changes.',
    priceLabel: '$1.99',
    consumable: false,
  },
  {
    id: 'season_pass',
    title: 'Season Pass',
    description: 'Premium offline cap (24h) + exclusive cosmetics track.',
    priceLabel: '$6.99',
    consumable: false,
  },
];

export type PurchaseApplyResult = { ok: true; message: string } | { ok: false; message: string };

function isOwned(productId: IapProductId): boolean {
  const settings = get(settingsStore);
  const meta = get(metaStore);
  if (!settings || !meta) return false;
  switch (productId) {
    case 'remove_ads':
      return settings.adsRemoved;
    case 'season_pass':
      return settings.hasPremium;
    case 'skin_nebula':
      return meta.inventory.ownedSkinIds.includes('skin_nebula');
    default:
      return false;
  }
}

export function getProductState(productId: IapProductId): 'available' | 'owned' {
  return isOwned(productId) ? 'owned' : 'available';
}

async function applyEntitlement(productId: IapProductId): Promise<PurchaseApplyResult> {
  const meta = get(metaStore);
  if (!meta) return { ok: false, message: 'Save not loaded yet.' };

  switch (productId) {
    case 'remove_ads':
      await settingsStore.update({ adsRemoved: true });
      configureAdsService(true);
      return { ok: true, message: 'Ads removed. Rewarded bonuses auto-grant now.' };
    case 'starter_pack':
      await playerStore.addCredits(5000);
      await metaStore.updateInventory({
        ownedSkinIds: meta.inventory.ownedSkinIds.includes('skin_nebula')
          ? meta.inventory.ownedSkinIds
          : [...meta.inventory.ownedSkinIds, 'skin_nebula'],
        equippedSkinIds: ['skin_nebula'],
      });
      await settingsStore.update({ adsRemoved: true });
      configureAdsService(true);
      return { ok: true, message: 'Starter Pack applied: +5,000 Credits and Nebula Finish skin.' };
    case 'credit_pack_small':
      await playerStore.addCredits(2500);
      return { ok: true, message: '+2,500 Credits added.' };
    case 'credit_pack_large':
      await playerStore.addCredits(12000);
      return { ok: true, message: '+12,000 Credits added.' };
    case 'skin_nebula':
      await metaStore.updateInventory({
        ownedSkinIds: meta.inventory.ownedSkinIds.includes('skin_nebula')
          ? meta.inventory.ownedSkinIds
          : [...meta.inventory.ownedSkinIds, 'skin_nebula'],
        equippedSkinIds: ['skin_nebula'],
      });
      return { ok: true, message: 'Nebula Finish skin unlocked and equipped.' };
    case 'season_pass':
      await settingsStore.update({ hasPremium: true });
      return { ok: true, message: 'Season Pass active — 24h offline cap unlocked.' };
    default:
      return { ok: false, message: 'Unknown product.' };
  }
}

export async function purchaseProduct(productId: IapProductId): Promise<PurchaseApplyResult> {
  if (
    getProductState(productId) === 'owned' &&
    !SHOP_PRODUCTS.find((p) => p.id === productId)?.consumable
  ) {
    return { ok: false, message: 'Already owned.' };
  }

  const outcome = await getPurchaseService().purchase(productId);
  if (outcome === 'cancelled') return { ok: false, message: 'Purchase cancelled.' };
  if (outcome === 'error') return { ok: false, message: 'Purchase failed. Try again later.' };

  const result = await applyEntitlement(productId);
  if (result.ok) {
    await metaStore.recordPurchase();
  }
  return result;
}

export async function restorePurchasesFromStore(): Promise<{
  restoredCount: number;
  messages: string[];
}> {
  const { restoredCount } = await getPurchaseService().restore();
  // Mock restore returns 0 — native billing will map receipts to entitlements in Phase 8.
  return { restoredCount, messages: [] };
}
