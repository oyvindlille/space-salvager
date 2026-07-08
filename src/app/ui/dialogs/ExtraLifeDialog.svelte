<script lang="ts">
  import { getAdsService } from '$app/services/adsService';
  import {
      declineExtraLife,
      grantExtraLife,
  } from '$app/services/rewardedPlacementService';
  import { gameSessionStore } from '$app/stores/gameSessionStore';
  import { settingsStore } from '$app/stores/settingsStore';
  import Button from '$app/ui/components/Button.svelte';
  import Dialog from '$app/ui/components/Dialog.svelte';

  let watching = false;

  $: adsRemoved = $settingsStore?.adsRemoved ?? false;
  $: canOffer = getAdsService().canOfferRewarded('extra_life', {
    adsRemoved,
    inGameplay: false,
    runStartingSoon: false,
    extraLifeOfferOpen: true,
  });

  async function watchAd(): Promise<void> {
    if (watching) return;
    watching = true;
    try {
      const ok = await grantExtraLife();
      if (ok) gameSessionStore.setExtraLifeOffer(false);
    } finally {
      watching = false;
    }
  }

  function giveUp(): void {
    gameSessionStore.setExtraLifeOffer(false);
    declineExtraLife();
  }
</script>

<Dialog zIndex={50}>
  <div class="panel">
    <h2>Ship Destroyed</h2>
    <p>Watch a short ad to continue with 50% HP and brief invulnerability?</p>
    <div class="actions">
      <Button disabled={watching || !canOffer} fullWidth on:click={watchAd}>
        {#if watching}
          Watching…
        {:else if adsRemoved}
          Continue (Remove Ads)
        {:else}
          Watch Ad — Extra Life
        {/if}
      </Button>
      <Button variant="secondary" fullWidth on:click={giveUp}>End Run</Button>
    </div>
  </div>
</Dialog>

<style>
  .panel {
    text-align: center;
  }

  h2 {
    margin: 0 0 8px;
  }

  p {
    margin: 0 0 20px;
    font-size: 14px;
    opacity: 0.85;
    line-height: 1.4;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
</style>
