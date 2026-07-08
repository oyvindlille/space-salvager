<script lang="ts">
  import { onMount } from 'svelte';
  import { playerStore } from '$app/stores/playerStore';
  import { getHangarNodes, purchaseHangarLevel } from '$app/services/metaProgressionService';
  import { costForLevel, canAffordNextLevel } from '$game/economy/costCurve';
  import type { HangarNodeConfig } from '$game/config/schemas';

  let nodes: HangarNodeConfig[] = [];
  let pending: string | null = null;

  onMount(async () => {
    nodes = await getHangarNodes();
  });

  $: credits = $playerStore?.credits ?? 0;
  $: levels = Object.fromEntries(
    nodes.map((n) => [n.id, $playerStore?.hangarLevels[n.id] ?? 0]),
  ) as Record<string, number>;

  function cost(node: HangarNodeConfig): number | null {
    const level = levels[node.id] ?? 0;
    return level >= node.maxLevel ? null : costForLevel(node.baseCost, node.costGrowth, level);
  }

  function affordable(node: HangarNodeConfig): boolean {
    const level = levels[node.id] ?? 0;
    return canAffordNextLevel(level, node.maxLevel, node.baseCost, node.costGrowth, credits);
  }

  async function buy(node: HangarNodeConfig): Promise<void> {
    pending = node.id;
    await purchaseHangarLevel(node);
    pending = null;
  }

  function formatAmount(node: HangarNodeConfig): string {
    const pct = node.modifierType === 'percent';
    const amount = node.amountPerLevel * (pct ? 100 : 1);
    return `${amount > 0 ? '+' : ''}${amount}${pct ? '%' : ''} ${node.stat}`;
  }
</script>

<div class="page">
  <h2>Hangar</h2>
  <p class="hint">Spend Credits to permanently raise ship stats. Applies to every future run.</p>
  <ul class="node-list">
    {#each nodes as node (node.id)}
      <li class="node">
        <div class="node-info">
          <strong>{node.name}</strong>
          <span class="desc">{node.description}</span>
          <span class="level"
            >Level {levels[node.id] ?? 0} / {node.maxLevel} ({formatAmount(node)}/lvl)</span
          >
        </div>
        {#if cost(node) === null}
          <span class="maxed">MAX</span>
        {:else}
          <button disabled={!affordable(node) || pending === node.id} on:click={() => buy(node)}>
            {cost(node)} cr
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
