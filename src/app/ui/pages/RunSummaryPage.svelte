<script lang="ts">
  import { getAdsService } from '$app/services/adsService';
  import { formatDuration } from '$app/services/formatters';
  import type { RunEndedPayload } from '$app/services/gameBridge';
  import {
      grantDoubleCredits,
      grantLegendaryChest,
      type LegendaryChestResult,
  } from '$app/services/rewardedPlacementService';
  import { settingsStore } from '$app/stores/settingsStore';
  import Button from '$app/ui/components/Button.svelte';
  import Dialog from '$app/ui/components/Dialog.svelte';

  export let summary: RunEndedPayload;
  export let onContinue: () => void;

  let doubling = false;
  let doubled = false;
  let openingChest = false;
  let chestOpened = false;
  let chestResult: LegendaryChestResult | null = null;
  let displayCredits = summary.creditsEarned;

  $: durationLabel = formatDuration(summary.durationMs);
  $: adsRemoved = $settingsStore?.adsRemoved ?? false;
  $: adCtx = {
    adsRemoved,
    inGameplay: false,
    runStartingSoon: false,
    onRunSummary: true,
  };
  $: canDouble = getAdsService().canOfferRewarded('double_credits', adCtx);
  $: canChest = getAdsService().canOfferRewarded('legendary_chest', adCtx);

  async function watchDoubleCredits(): Promise<void> {
    if (doubling || doubled || !canDouble) return;
    doubling = true;
    try {
      const ok = await grantDoubleCredits(summary.creditsEarned);
      if (ok) {
        doubled = true;
        displayCredits += summary.creditsEarned;
      }
    } finally {
      doubling = false;
    }
  }

  async function openChest(): Promise<void> {
    if (openingChest || chestOpened || !canChest) return;
    openingChest = true;
    try {
      const result = await grantLegendaryChest();
      if (result) {
        chestOpened = true;
        chestResult = result;
      }
    } finally {
      openingChest = false;
    }
  }
</script>

<Dialog zIndex={25}>
  <div class="panel">
    <h1>Run Complete</h1>
    <dl>
      <dt>Survived</dt>
      <dd>{durationLabel}</dd>
      <dt>Wave Reached</dt>
      <dd>{summary.waveReached}</dd>
      <dt>Kills</dt>
      <dd>{summary.kills}</dd>
      <dt>Damage Done</dt>
      <dd>{Math.round(summary.damageDone)}</dd>
      <dt>Credits Earned</dt>
      <dd>{displayCredits}{doubled ? ' (doubled)' : ''}</dd>
    </dl>

    <div class="ad-slots">
      <Button disabled={doubling || doubled || !canDouble} on:click={watchDoubleCredits}>
        {#if doubled}
          Credits Doubled!
        {:else if doubling}
          Watching…
        {:else if adsRemoved}
          Double Credits (Remove Ads)
        {:else}
          Watch Ad — Double Credits
        {/if}
      </Button>
      <Button disabled={openingChest || chestOpened || !canChest} on:click={openChest}>
        {#if chestOpened && chestResult?.kind === 'artifact'}
          Unlocked: {chestResult.name}
        {:else if chestOpened}
          All artifacts owned
        {:else if openingChest}
          Opening…
        {:else if adsRemoved}
          Legendary Chest (Remove Ads)
        {:else}
          Watch Ad — Legendary Chest
        {/if}
      </Button>
    </div>

    <Button variant="primary" fullWidth on:click={onContinue}>Continue</Button>
  </div>
</Dialog>

<style>
  .panel {
    text-align: center;
  }

  h1 {
    margin: 0 0 20px;
  }

  dl {
    display: grid;
    grid-template-columns: 1fr 1fr;
    row-gap: 8px;
    margin: 0 0 24px;
    text-align: left;
  }

  dt {
    opacity: 0.7;
  }

  dd {
    margin: 0;
    text-align: right;
    font-weight: 600;
  }

  .ad-slots {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-bottom: 16px;
  }
</style>
