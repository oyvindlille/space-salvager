<script lang="ts">
  import { doubleIdleReward } from '$app/services/idleRewardService';
  import { getAdsService } from '$app/services/adsService';
  import { settingsStore } from '$app/stores/settingsStore';
  import Button from '$app/ui/components/Button.svelte';
  import Dialog from '$app/ui/components/Dialog.svelte';
  import type { IdleRewardResult } from '$game/economy/idleRewards';

  export let result: IdleRewardResult;
  export let onClose: () => void;

  let doubling = false;
  let doubled = false;

  $: hours = (result.cappedElapsedMs / 3_600_000).toFixed(1);
  $: adsRemoved = $settingsStore?.adsRemoved ?? false;
  $: canDouble = getAdsService().canOfferRewarded('double_offline_reward', {
    adsRemoved,
    inGameplay: false,
    runStartingSoon: false,
    offlineRewardOpen: true,
  });

  async function watchAdToDouble(): Promise<void> {
    if (doubling || doubled || !canDouble) return;
    doubling = true;
    try {
      const ok = await doubleIdleReward(result);
      if (ok) doubled = true;
    } finally {
      doubling = false;
    }
  }
</script>

<Dialog zIndex={50}>
  <div class="panel">
    <h1>Welcome Back</h1>
    <p>Your Crew kept working while you were away ({hours}h).</p>
    <dl>
      <dt>Credits</dt>
      <dd>+{result.creditsEarned}</dd>
      <dt>Research</dt>
      <dd>+{result.researchEarned}</dd>
    </dl>
    <Button
      disabled={doubling || doubled || !canDouble}
      title={adsRemoved ? 'Included with Remove Ads' : undefined}
      fullWidth
      on:click={watchAdToDouble}
    >
      {#if doubled}
        Reward Doubled!
      {:else if doubling}
        Watching…
      {:else if adsRemoved}
        Double Reward (Remove Ads)
      {:else}
        Watch Ad to Double
      {/if}
    </Button>
    <Button variant="primary" fullWidth on:click={onClose}>Continue</Button>
  </div>
</Dialog>

<style>
  .panel {
    text-align: center;
  }

  h1 {
    margin: 0 0 8px;
  }

  p {
    opacity: 0.75;
    font-size: 13px;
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

  :global(.panel .btn) {
    margin-top: 10px;
  }
</style>
