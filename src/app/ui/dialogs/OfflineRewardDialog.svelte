<script lang="ts">
  import Button from '$app/ui/components/Button.svelte';
  import Dialog from '$app/ui/components/Dialog.svelte';
  import type { IdleRewardResult } from '$game/economy/idleRewards';

  export let result: IdleRewardResult;
  export let onClose: () => void;

  $: hours = (result.cappedElapsedMs / 3_600_000).toFixed(1);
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
    <Button disabled title="Rewarded ads land in Phase 6" fullWidth>
      Watch Ad to Double (coming soon)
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
