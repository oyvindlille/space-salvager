<script lang="ts">
  import { getHangarNodes, purchaseHangarLevel } from '$app/services/metaProgressionService';
  import { playerStore } from '$app/stores/playerStore';
  import { purchaseConfirmStore } from '$app/stores/purchaseConfirmStore';
  import BaseSubPage from '$app/ui/components/BaseSubPage.svelte';
  import UpgradeRow from '$app/ui/components/UpgradeRow.svelte';
  import type { HangarNodeConfig } from '$game/config/schemas';
  import { canAffordNextLevel, costForLevel } from '$game/economy/costCurve';
  import { onMount } from 'svelte';

  interface Row {
    node: HangarNodeConfig;
    level: number;
    cost: number | null;
    affordable: boolean;
    amountLabel: string;
  }

  let nodes: HangarNodeConfig[] = [];
  let pending: string | null = null;

  onMount(async () => {
    nodes = await getHangarNodes();
  });

  function formatAmount(node: HangarNodeConfig): string {
    const pct = node.modifierType === 'percent';
    const amount = node.amountPerLevel * (pct ? 100 : 1);
    return `${amount > 0 ? '+' : ''}${amount}${pct ? '%' : ''} ${node.stat}`;
  }

  $: rows = nodes.map((node): Row => {
    const level = $playerStore?.hangarLevels[node.id] ?? 0;
    const credits = $playerStore?.credits ?? 0;
    const cost =
      level >= node.maxLevel ? null : costForLevel(node.baseCost, node.costGrowth, level);
    const affordable = canAffordNextLevel(
      level,
      node.maxLevel,
      node.baseCost,
      node.costGrowth,
      credits,
    );
    return { node, level, cost, affordable, amountLabel: formatAmount(node) };
  });

  function buy(row: Row): void {
    if (row.cost === null) return;
    const doBuy = async () => {
      pending = row.node.id;
      await purchaseHangarLevel(row.node);
      pending = null;
    };
    purchaseConfirmStore.maybeConfirm(
      row.cost,
      {
        title: 'Confirm Purchase',
        message: `Upgrade ${row.node.name} to level ${row.level + 1}?`,
        costLabel: `${row.cost} Credits`,
      },
      doBuy,
    );
  }
</script>

<BaseSubPage
  title="Hangar"
  hint="Spend Credits to permanently raise ship stats. Applies to every future run."
>
  {#each rows as row (row.node.id)}
    <UpgradeRow
      title={row.node.name}
      description={row.node.description}
      meta="Level {row.level} / {row.node.maxLevel} ({row.amountLabel}/lvl)"
      statusLabel={row.cost === null ? 'MAX' : undefined}
      actionLabel={row.cost !== null ? `${row.cost} cr` : undefined}
      actionDisabled={row.cost !== null && (!row.affordable || pending === row.node.id)}
      actionTitle={row.cost !== null && !row.affordable ? 'Not enough Credits' : undefined}
      on:action={() => buy(row)}
    />
  {/each}
</BaseSubPage>
