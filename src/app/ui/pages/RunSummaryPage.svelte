<script lang="ts">
  import type { RunEndedPayload } from '$app/services/gameBridge';

  export let summary: RunEndedPayload;
  export let onContinue: () => void;

  $: durationLabel = formatDuration(summary.durationMs);

  function formatDuration(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
</script>

<div class="overlay">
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
    <button on:click={onContinue}>Continue</button>
  </div>
</div>

<style>
  .overlay {
    position: absolute;
    inset: 0;
    background: rgba(5, 5, 10, 0.85);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: sans-serif;
    color: #fff;
  }

  .panel {
    width: min(90%, 380px);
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

  button {
    width: 100%;
    padding: 12px;
    border-radius: 8px;
    border: none;
    background: #66ccff;
    color: #05050a;
    font-weight: 600;
    font-size: 15px;
    cursor: pointer;
  }
</style>
