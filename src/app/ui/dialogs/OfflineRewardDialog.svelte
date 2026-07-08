<script lang="ts">
  import type { IdleRewardResult } from '$game/economy/idleRewards';

  export let result: IdleRewardResult;
  export let onClose: () => void;

  $: hours = (result.cappedElapsedMs / 3_600_000).toFixed(1);
</script>

<div class="overlay">
  <div class="panel">
    <h1>Welcome Back</h1>
    <p>Your Crew kept working while you were away ({hours}h).</p>
    <dl>
      <dt>Credits</dt>
      <dd>+{result.creditsEarned}</dd>
      <dt>Research</dt>
      <dd>+{result.researchEarned}</dd>
    </dl>
    <!-- Stub: ads don't exist until Phase 6 — disabled here rather than wired to a real ad service. -->
    <button class="ad-cta" disabled title="Rewarded ads land in Phase 6">
      Watch Ad to Double (coming soon)
    </button>
    <button class="continue" on:click={onClose}>Continue</button>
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
    z-index: 10;
  }
  .panel {
    width: min(90%, 380px);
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
  button {
    width: 100%;
    padding: 12px;
    border-radius: 8px;
    border: none;
    font-weight: 600;
    font-size: 15px;
    cursor: pointer;
    margin-top: 10px;
  }
  .ad-cta {
    background: #333;
    color: #888;
    cursor: not-allowed;
  }
  .continue {
    background: #66ccff;
    color: #05050a;
  }
</style>
