<script lang="ts">
  import Button from '$app/ui/components/Button.svelte';
  import Card from '$app/ui/components/Card.svelte';
  import CurrencyBar from '$app/ui/components/CurrencyBar.svelte';
  import PageShell from '$app/ui/components/PageShell.svelte';
</script>

<div class="page">
  <CurrencyBar />
  <PageShell title="Shop">
    <p class="hint">Real-money purchases land in Phase 6. Preview layout reserved now.</p>

    <section>
      <h2>Remove Ads</h2>
      <Card>
        <p>Play without interruptions. Auto-grants rewarded bonuses.</p>
        <Button disabled title="IAP lands in Phase 6">$4.99 — Coming Soon</Button>
      </Card>
    </section>

    <section>
      <h2>Starter Pack</h2>
      <Card>
        <p>Credits boost + cosmetic skin.</p>
        <Button disabled title="IAP lands in Phase 6">$2.99 — Coming Soon</Button>
      </Card>
    </section>

    <section>
      <h2>Credit Packs</h2>
      <Card>
        <p>Convenience Credits bundles — never required for progression.</p>
        <Button disabled title="IAP lands in Phase 6">From $0.99 — Coming Soon</Button>
      </Card>
    </section>

    <section>
      <h2>Cosmetic Skins</h2>
      <Card>
        <p>Ship appearance only — no stat changes.</p>
        <Button disabled title="IAP lands in Phase 6">Browse — Coming Soon</Button>
      </Card>
    </section>

    <section>
      <h2>Season Pass</h2>
      <Card>
        <p>Seasonal cosmetics track — post-launch.</p>
        <Button disabled title="IAP lands in Phase 6">Coming Soon</Button>
      </Card>
    </section>
  </PageShell>
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .hint {
    opacity: 0.7;
    font-size: 13px;
    margin: 0 0 20px;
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
