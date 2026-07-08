<script lang="ts">
  import type { ResearchNodeConfig } from '$game/config/schemas';
  import UpgradeRow from './UpgradeRow.svelte';

  export let branch: string;
  export let rows: {
    node: ResearchNodeConfig;
    unlocked: boolean;
    eligible: boolean;
  }[];
  export let pending: string | null;
  export let onUnlock: (node: ResearchNodeConfig) => void;

  let expanded = true;

  function effectLabel(node: ResearchNodeConfig): string {
    const effect = node.effect;
    return effect.modifierType === 'percent'
      ? `+${effect.amount * 100}% ${effect.stat}`
      : `+${effect.amount} ${effect.stat}`;
  }
</script>

<section class="branch">
  <button class="branch-header" on:click={() => (expanded = !expanded)}>
    <span class="name">{branch}</span>
    <span class="chevron" class:open={expanded}>›</span>
  </button>

  {#if expanded}
    <div class="nodes">
      {#each rows as row (row.node.id)}
        <UpgradeRow
          title={row.node.name}
          description={effectLabel(row.node)}
          statusLabel={row.unlocked ? 'UNLOCKED' : undefined}
          actionLabel={!row.unlocked ? `${row.node.cost} rp` : undefined}
          actionDisabled={!row.unlocked && (!row.eligible || pending === row.node.id)}
          actionTitle={!row.unlocked && !row.eligible
            ? 'Prerequisite or Research required'
            : undefined}
          on:action={() => onUnlock(row.node)}
        />
      {/each}
    </div>
  {/if}
</section>

<style>
  .branch {
    margin-bottom: 8px;
  }

  .branch-header {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 12px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-radius: 8px;
    background: rgba(185, 139, 255, 0.1);
    color: #fff;
    font-weight: 600;
    font-size: 14px;
    cursor: pointer;
    text-transform: capitalize;
    min-height: 44px;
  }

  .chevron {
    display: inline-block;
    transition: transform 0.15s;
    opacity: 0.7;
  }

  .chevron.open {
    transform: rotate(90deg);
  }

  .nodes {
    display: flex;
    flex-direction: column;
    gap: 8px;
    margin-top: 8px;
    padding-left: 4px;
  }
</style>
