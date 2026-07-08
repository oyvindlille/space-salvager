<script lang="ts">
  import { formatDuration } from '$app/services/formatters';
  import type { RunEndedPayload } from '$app/services/gameBridge';
  import Button from '$app/ui/components/Button.svelte';
  import Dialog from '$app/ui/components/Dialog.svelte';

  export let summary: RunEndedPayload;
  export let onContinue: () => void;

  $: durationLabel = formatDuration(summary.durationMs);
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
      <dd>{summary.creditsEarned}</dd>
    </dl>

    <!-- Rewarded-ad CTA slots — stubbed until Phase 6 -->
    <div class="ad-slots">
      <Button disabled title="Phase 6">Double Credits (coming soon)</Button>
      <Button disabled title="Phase 6">Legendary Chest (coming soon)</Button>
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
    opacity: 0.5;
  }
</style>
