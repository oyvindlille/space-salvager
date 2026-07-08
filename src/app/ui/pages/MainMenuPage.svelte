<script lang="ts">
  import { navigate } from '$app/services/router';
  import Button from '$app/ui/components/Button.svelte';
  import CurrencyBar from '$app/ui/components/CurrencyBar.svelte';
  import PageShell from '$app/ui/components/PageShell.svelte';

  function play(): void {
    navigate('/loadout');
  }

  function openAchievements(): void {
    navigate('/achievements');
  }

  function openStatistics(): void {
    navigate('/statistics');
  }
</script>

<div class="page">
  <CurrencyBar />
  <PageShell scroll={false}>
    <div class="hero">
      <div class="ship-preview" aria-hidden="true">🚀</div>
      <p class="tagline">Salvage the void. Survive the waves.</p>
    </div>

    <!-- Daily/LiveOps banner slot — reserved for Phase 7/9 -->
    <div class="daily-slot" aria-hidden="true"></div>

    <div class="cta-area">
      <Button variant="primary" fullWidth on:click={play}>Play</Button>
    </div>

    <div class="secondary-links">
      <button class="link" on:click={openAchievements}>Achievements</button>
      <button class="link" on:click={openStatistics}>Statistics</button>
    </div>
  </PageShell>
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .hero {
    flex: 1;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    text-align: center;
    gap: 12px;
    min-height: 200px;
  }

  .ship-preview {
    font-size: 64px;
    filter: drop-shadow(0 0 20px rgba(102, 204, 255, 0.4));
  }

  .tagline {
    margin: 0;
    opacity: 0.7;
    font-size: 14px;
  }

  .daily-slot {
    height: 48px;
    margin-bottom: 16px;
    border-radius: 8px;
    border: 1px dashed rgba(255, 255, 255, 0.1);
    opacity: 0.3;
  }

  .cta-area {
    margin-bottom: 16px;
  }

  .secondary-links {
    display: flex;
    justify-content: center;
    gap: 20px;
  }

  .link {
    background: none;
    border: none;
    color: #66ccff;
    font-size: 13px;
    cursor: pointer;
    padding: 8px;
    min-height: 44px;
  }
</style>
