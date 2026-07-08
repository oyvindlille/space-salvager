<script lang="ts">
  import { getCrewNodes, purchaseCrewLevel } from '$app/services/metaProgressionService';
  import { playerStore } from '$app/stores/playerStore';
  import { purchaseConfirmStore } from '$app/stores/purchaseConfirmStore';
  import BaseSubPage from '$app/ui/components/BaseSubPage.svelte';
  import UpgradeRow from '$app/ui/components/UpgradeRow.svelte';
  import type { CrewConfig } from '$game/config/schemas';
  import { canAffordNextLevel, costForLevel } from '$game/economy/costCurve';
  import { onMount } from 'svelte';

  interface Row {
    crew: CrewConfig;
    level: number;
    cost: number | null;
    affordable: boolean;
    rateLabel: string;
  }

  let crewNodes: CrewConfig[] = [];
  let pending: string | null = null;

  onMount(async () => {
    crewNodes = await getCrewNodes();
  });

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
    const unit = crew.effect === 'creditsPerHour' ? 'credits/hr' : 'research/hr';
    return {
      crew,
      level,
      cost,
      affordable,
      rateLabel: `+${crew.amountPerLevel} ${unit} per level`,
    };
  });

  function hire(row: Row): void {
    if (row.cost === null) return;
    const doHire = async () => {
      pending = row.crew.id;
      await purchaseCrewLevel(row.crew);
      pending = null;
    };
    purchaseConfirmStore.maybeConfirm(
      row.cost,
      {
        title: 'Hire Crew',
        message: `Promote ${row.crew.name} to level ${row.level + 1}?`,
        costLabel: `${row.cost} Credits`,
      },
      doHire,
    );
  }
</script>

<BaseSubPage
  title="Crew"
  hint="Hire crew for idle bonuses — they keep earning Credits/Research while you're away."
>
  {#each rows as row (row.crew.id)}
    <UpgradeRow
      title={row.crew.name}
      description={row.crew.description}
      meta="Level {row.level} / {row.crew.maxLevel} ({row.rateLabel})"
      statusLabel={row.cost === null ? 'MAX' : undefined}
      actionLabel={row.cost !== null ? `${row.cost} cr` : undefined}
      actionDisabled={row.cost !== null && (!row.affordable || pending === row.crew.id)}
      actionTitle={row.cost !== null && !row.affordable ? 'Not enough Credits' : undefined}
      on:action={() => hire(row)}
    />
  {/each}
</BaseSubPage>
