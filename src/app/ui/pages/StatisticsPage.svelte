<script lang="ts">
  import { formatCurrency, formatDuration } from '$app/services/formatters';
  import { navigate } from '$app/services/router';
  import { metaStore } from '$app/stores/metaStore';
  import { playerStore } from '$app/stores/playerStore';
  import Button from '$app/ui/components/Button.svelte';
  import PageShell from '$app/ui/components/PageShell.svelte';

  $: stats = $metaStore?.statistics;
</script>

<div class="page">
  <PageShell title="Statistics">
    <Button variant="secondary" on:click={() => navigate('/settings')}>Back to Settings</Button>

    {#if stats}
      <dl class="stats">
        <dt>Runs Started</dt>
        <dd>{stats.runsStarted}</dd>
        <dt>Runs Won</dt>
        <dd>{stats.runsWon}</dd>
        <dt>Runs Lost</dt>
        <dd>{stats.runsLost}</dd>
        <dt>Highest Wave</dt>
        <dd>{stats.highestWave}</dd>
        <dt>Highest Sector</dt>
        <dd>{stats.highestSector}</dd>
        <dt>Total Enemies Killed</dt>
        <dd>{formatCurrency(stats.totalEnemiesKilled)}</dd>
        <dt>Total Credits Earned</dt>
        <dd>{formatCurrency(stats.totalCreditsEarned)}</dd>
        <dt>Total Damage Done</dt>
        <dd>{formatCurrency(Math.round(stats.totalDamageDone))}</dd>
        <dt>Ads Watched</dt>
        <dd>{stats.adsWatched}</dd>
        <dt>Purchases</dt>
        <dd>{stats.purchases}</dd>
        <dt>Bosses Defeated</dt>
        <dd>{stats.bossesDefeated}</dd>
        <dt>Play Time</dt>
        <dd>{formatDuration(stats.playTimeMs)}</dd>
        <dt>Sector Reached</dt>
        <dd>{$playerStore?.sectorReached ?? 1}</dd>
      </dl>
    {/if}
  </PageShell>
</div>

<style>
  .page {
    height: 100%;
  }

  .stats {
    display: grid;
    grid-template-columns: 1fr auto;
    gap: 10px 16px;
    margin-top: 16px;
    font-size: 14px;
  }

  dt {
    opacity: 0.7;
  }

  dd {
    margin: 0;
    font-weight: 600;
    text-align: right;
  }
</style>
