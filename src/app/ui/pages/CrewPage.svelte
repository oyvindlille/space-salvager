<script lang="ts">
  import { onMount } from 'svelte';
  import { playerStore } from '$app/stores/playerStore';
  import { getCrewNodes, purchaseCrewLevel } from '$app/services/metaProgressionService';
  import { costForLevel, canAffordNextLevel } from '$game/economy/costCurve';
  import type { CrewConfig } from '$game/config/schemas';

  interface Row {
    crew: CrewConfig;
    level: number;
    cost: number | null;
    affordable: boolean;
  }

  let crewNodes: CrewConfig[] = [];
  let pending: string | null = null;

  onMount(async () => {
    crewNodes = await getCrewNodes();
  });

  // See HangarPage's comment: bake per-row state into a single reactive `rows` array rather than
  // reading `$playerStore` inside plain template helper functions, which Svelte won't re-run.
  $: rows = crewNodes.map((crew): Row => {
    const level = $playerStore?.crewLevels[crew.id] ?? 0;
    const credits = $playerStore?.credits ?? 0;
    const cost =
      level >= crew.maxLevel ? null : costForLevel(crew.baseCost, crew.costGrowth, level);
    const affordable = canAffordNextLevel(
      level,
      crew.maxLevel,
      crew.baseCost,
      crew.costGrowth,
      credits,
    );
    return { crew, level, cost, affordable };
  });

  async function hire(row: Row): Promise<void> {
    pending = row.crew.id;
    await purchaseCrewLevel(row.crew);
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
    {#each rows as row (row.crew.id)}
      <li class="node">
        <div class="node-info">
          <strong>{row.crew.name}</strong>
          <span class="desc">{row.crew.description}</span>
          <span class="level">
            Level {row.level} / {row.crew.maxLevel} (+{row.crew.amountPerLevel}
            {row.crew.effect === 'creditsPerHour' ? 'credits/hr' : 'research/hr'} per level)
          </span>
        </div>
        {#if row.cost === null}
          <span class="maxed">MAX</span>
        {:else}
          <button disabled={!row.affordable || pending === row.crew.id} on:click={() => hire(row)}>
            {row.cost} cr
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
