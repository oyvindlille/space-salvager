<script lang="ts">
  import { getResearchNodes, unlock } from '$app/services/researchService';
  import { playerStore } from '$app/stores/playerStore';
  import BaseSubPage from '$app/ui/components/BaseSubPage.svelte';
  import ResearchTreeView from '$app/ui/components/ResearchTreeView.svelte';
  import type { ResearchNodeConfig } from '$game/config/schemas';
  import { canUnlockNode } from '$game/systems/researchTree';
  import { onMount } from 'svelte';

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

  async function buy(node: ResearchNodeConfig): Promise<void> {
    pending = node.id;
    await unlock(node);
    pending = null;
  }
</script>

<BaseSubPage
  title="Research Lab"
  hint="Spend Research to permanently unlock passive bonuses across 12 branches."
>
  {#each byBranch as group (group.branch)}
    <ResearchTreeView branch={group.branch} rows={group.rows} {pending} onUnlock={buy} />
  {/each}
</BaseSubPage>
