<script lang="ts">
  import {
      getProductState,
      purchaseProduct,
      SHOP_PRODUCTS,
      type PurchaseApplyResult,
  } from '$app/services/purchaseEntitlementService';
  import { metaStore } from '$app/stores/metaStore';
  import { settingsStore } from '$app/stores/settingsStore';
  import Button from '$app/ui/components/Button.svelte';
  import Card from '$app/ui/components/Card.svelte';
  import CurrencyBar from '$app/ui/components/CurrencyBar.svelte';
  import PageShell from '$app/ui/components/PageShell.svelte';

  let pendingId: string | null = null;
  let lastResult: PurchaseApplyResult | null = null;

  $: _meta = $metaStore;
  $: _settings = $settingsStore;
  $: productRows = SHOP_PRODUCTS.map((product) => ({
    product,
    owned: getProductState(product.id) === 'owned',
  }));

  async function buy(productId: (typeof SHOP_PRODUCTS)[number]['id']): Promise<void> {
    if (pendingId) return;
    pendingId = productId;
    lastResult = null;
    try {
      lastResult = await purchaseProduct(productId);
    } finally {
      pendingId = null;
    }
  }
</script>

<div class="page">
  <CurrencyBar />
  <PageShell title="Shop">
    {#if lastResult}
      <p class="result" class:ok={lastResult.ok}>{lastResult.message}</p>
    {/if}

    {#each productRows as row (row.product.id)}
      <section>
        <h2>{row.product.title}</h2>
        <Card>
          <p>{row.product.description}</p>
          {#if row.owned && !row.product.consumable}
            <Button disabled>Owned</Button>
          {:else}
            <Button disabled={pendingId !== null} on:click={() => buy(row.product.id)}>
              {pendingId === row.product.id ? 'Processing…' : `${row.product.priceLabel} — Buy`}
            </Button>
          {/if}
        </Card>
      </section>
    {/each}
  </PageShell>
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .result {
    font-size: 13px;
    margin: 0 0 16px;
    padding: 10px 12px;
    border-radius: 8px;
    background: rgba(255, 80, 80, 0.15);
    color: #ffaaaa;
  }

  .result.ok {
    background: rgba(80, 255, 160, 0.12);
    color: #7dffb0;
  }

  section {
    margin-bottom: 16px;
  }

  h2 {
    margin: 0 0 8px;
    font-size: 15px;
  }

  section :global(.card) {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }

  section p {
    margin: 0;
    font-size: 13px;
    opacity: 0.8;
  }
</style>
