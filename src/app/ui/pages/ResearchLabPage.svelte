<script lang="ts">
  import { onMount } from 'svelte';
  import { playerStore } from '$app/stores/playerStore';
  import { getResearchNodes, unlock } from '$app/services/researchService';
  import { canUnlockNode } from '$game/systems/researchTree';
  import type { ResearchNodeConfig } from '$game/config/schemas';

  const BRANCH_ORDER = [
    'damage',
    'defense',
    'economy',
    'utility',
    'luck',
    'xp',
    'movement',
    'critical',
    'drones',
    'lasers',
    'missiles',
    'exploration',
  ] as const;

  interface Row {
    node: ResearchNodeConfig;
    unlocked: boolean;
    eligible: boolean;
  }

  let nodes: ResearchNodeConfig[] = [];
  let pending: string | null = null;

  onMount(async () => {
    nodes = await getResearchNodes();
  });

  // See HangarPage's comment on why this is a single reactive `rows`/`byBranch` computation rather
  // than template-level helper function calls that read `$playerStore` from closure.
  $: unlockedIds = $playerStore?.researchUnlockedIds ?? [];
  $: research = $playerStore?.research ?? 0;
  $: rows = nodes.map((node): Row => {
    const unlocked = unlockedIds.includes(node.id);
    const eligible = canUnlockNode(node, unlockedIds, research);
    return { node, unlocked, eligible };
  });
  $: byBranch = BRANCH_ORDER.map((branch) => ({
    branch,
    rows: rows.filter((r) => r.node.branch === branch),
  })).filter((g) => g.rows.length > 0);

  async function buy(row: Row): Promise<void> {
    pending = row.node.id;
    await unlock(row.node);
    pending = null;
  }
</script>

<div class="page">
  <h2>Research Lab</h2>
  <p class="hint">
    Spend Research (earned from runs' Salvage Multiplier / idle Crew) to permanently unlock passive
    bonuses across 12 branches. Nodes require their prerequisite unlocked first.
  </p>
  {#each byBranch as group (group.branch)}
    <h3 class="branch">{group.branch}</h3>
    <ul class="node-list">
      {#each group.rows as row (row.node.id)}
        <li class="node">
          <div class="node-info">
            <strong>{row.node.name}</strong>
            <span class="desc"
              >{row.node.effect.modifierType === 'percent'
                ? `+${row.node.effect.amount * 100}%`
                : `+${row.node.effect.amount}`}
              {row.node.effect.stat}</span
            >
          </div>
          {#if row.unlocked}
            <span class="maxed">UNLOCKED</span>
          {:else}
            <button disabled={!row.eligible || pending === row.node.id} on:click={() => buy(row)}>
              {row.node.cost} rp
            </button>
          {/if}
        </li>
      {/each}
    </ul>
  {/each}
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
  .branch {
    text-transform: capitalize;
    font-size: 14px;
    opacity: 0.8;
    margin: 16px 0 8px;
  }
  .node-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .node {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: rgba(255, 255, 255, 0.06);
    border-radius: 8px;
    padding: 8px 14px;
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
  button {
    padding: 8px 14px;
    border-radius: 6px;
    border: none;
    background: #b98bff;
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
