<script lang="ts">
  import { navigate } from '$app/services/router';
  import { getAchievementProgress, type AchievementProgress } from '$app/services/statsTracker';
  import Button from '$app/ui/components/Button.svelte';
  import Card from '$app/ui/components/Card.svelte';
  import PageShell from '$app/ui/components/PageShell.svelte';
  import ProgressBar from '$app/ui/components/ProgressBar.svelte';
  import { onMount } from 'svelte';

  let rows: AchievementProgress[] = [];

  onMount(async () => {
    rows = await getAchievementProgress();
  });
</script>

<div class="page">
  <PageShell title="Achievements">
    <Button variant="secondary" on:click={() => navigate('/settings')}>Back to Settings</Button>

    <ul class="list">
      {#each rows as row (row.definition.id)}
        <li>
          <Card padding={true}>
            <div class="row" class:locked={!row.unlocked}>
              <div class="info">
                <strong>{row.definition.name}</strong>
                <span class="desc">{row.definition.description}</span>
                {#if row.unlocked}
                  <span class="unlocked">Unlocked</span>
                {:else}
                  <div class="progress">
                    <ProgressBar fill={row.current / row.threshold} color="#66ccff" height={6} />
                    <span class="count">{row.current} / {row.threshold}</span>
                  </div>
                {/if}
              </div>
            </div>
          </Card>
        </li>
      {/each}
    </ul>
  </PageShell>
</div>

<style>
  .page {
    height: 100%;
  }

  .list {
    list-style: none;
    margin: 16px 0 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }

  .row.locked {
    opacity: 0.75;
  }

  .info {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }

  .desc {
    font-size: 12px;
    opacity: 0.7;
  }

  .unlocked {
    font-size: 11px;
    color: #7dffb0;
    text-transform: uppercase;
    font-weight: 600;
  }

  .progress {
    display: flex;
    flex-direction: column;
    gap: 4px;
    margin-top: 4px;
  }

  .count {
    font-size: 11px;
    opacity: 0.6;
  }
</style>
