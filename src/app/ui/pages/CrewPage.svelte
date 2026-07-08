<script lang="ts">
  import { onMount } from 'svelte';
  import { playerStore } from '$app/stores/playerStore';
  import { getCrewNodes, purchaseCrewLevel } from '$app/services/metaProgressionService';
  import { costForLevel, canAffordNextLevel } from '$game/economy/costCurve';
  import type { CrewConfig } from '$game/config/schemas';

  let crewNodes: CrewConfig[] = [];
  let pending: string | null = null;

  onMount(async () => {
    crewNodes = await getCrewNodes();
  });

  $: credits = $playerStore?.credits ?? 0;
  $: levels = Object.fromEntries(
    crewNodes.map((c) => [c.id, $playerStore?.crewLevels[c.id] ?? 0]),
  ) as Record<string, number>;

  function cost(crew: CrewConfig): number | null {
    const level = levels[crew.id] ?? 0;
    return level >= crew.maxLevel ? null : costForLevel(crew.baseCost, crew.costGrowth, level);
  }

  function affordable(crew: CrewConfig): boolean {
    const level = levels[crew.id] ?? 0;
    return canAffordNextLevel(level, crew.maxLevel, crew.baseCost, crew.costGrowth, credits);
  }

  async function hire(crew: CrewConfig): Promise<void> {
    pending = crew.id;
    await purchaseCrewLevel(crew);
    pending = null;
  }
</script>

<div class="page">
  <h2>Crew</h2>
  <p class="hint">
    Hire crew for idle bonuses — they keep earning Credits/Research while you're away, up to the
    offline cap (8h, 24h with Premium). See the Offline Reward dialog on your next return.
  </p>
  <ul class="node-list">
    {#each crewNodes as crew (crew.id)}
      <li class="node">
        <div class="node-info">
          <strong>{crew.name}</strong>
          <span class="desc">{crew.description}</span>
          <span class="level">
            Level {levels[crew.id] ?? 0} / {crew.maxLevel} (+{crew.amountPerLevel}
            {crew.effect === 'creditsPerHour' ? 'credits/hr' : 'research/hr'} per level)
          </span>
        </div>
        {#if cost(crew) === null}
          <span class="maxed">MAX</span>
        {:else}
          <button disabled={!affordable(crew) || pending === crew.id} on:click={() => hire(crew)}>
            {cost(crew)} cr
          </button>
        {/if}
      </li>
    {/each}
  </ul>
</div>

<style>
  .page {
    padding: 16px;
    color: #fff;
    font-family: sans-serif;
    overflow-y: auto;
    height: 100%;
    box-sizing: border-box;
  }
  h2 {
    margin: 0 0 4px;
  }
  .hint {
    opacity: 0.7;
    font-size: 13px;
    margin: 0 0 16px;
  }
  .node-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .node {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: rgba(255, 255, 255, 0.06);
    border-radius: 8px;
    padding: 10px 14px;
  }
  .node-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .desc {
    font-size: 12px;
    opacity: 0.7;
  }
  .level {
    font-size: 12px;
    opacity: 0.55;
  }
  button {
    padding: 8px 14px;
    border-radius: 6px;
    border: none;
    background: #66ccff;
    color: #05050a;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  button:disabled {
    background: #445;
    color: #99a;
    cursor: not-allowed;
  }
  .maxed {
    opacity: 0.6;
    font-size: 12px;
    font-weight: 600;
  }
</style>
