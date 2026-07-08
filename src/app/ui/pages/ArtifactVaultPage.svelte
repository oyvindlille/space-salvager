<script lang="ts">
  import { loadGameConfig } from '$app/services/configService';
  import {
      artifactCapacityForLevel,
      equipArtifact,
      getArtifactVaultConfig,
      purchaseArtifactVaultLevel,
      unequipArtifact,
  } from '$app/services/metaProgressionService';
  import { metaStore } from '$app/stores/metaStore';
  import { playerStore } from '$app/stores/playerStore';
  import { purchaseConfirmStore } from '$app/stores/purchaseConfirmStore';
  import BaseSubPage from '$app/ui/components/BaseSubPage.svelte';
  import UpgradeRow from '$app/ui/components/UpgradeRow.svelte';
  import type { ArtifactConfig, ArtifactVaultConfig } from '$game/config/schemas';
  import { canAffordNextLevel, costForLevel } from '$game/economy/costCurve';
  import { onMount } from 'svelte';

  interface Row {
    artifact: ArtifactConfig;
    owned: boolean;
    equipped: boolean;
  }

  let vaultConfig: ArtifactVaultConfig | null = null;
  let artifacts: ArtifactConfig[] = [];
  let pendingVault = false;
  let pendingArtifact: string | null = null;

  onMount(async () => {
    const [config, registries] = await Promise.all([getArtifactVaultConfig(), loadGameConfig()]);
    vaultConfig = config;
    artifacts = registries.artifacts.all();
  });

  $: vaultLevel = $playerStore?.artifactVaultLevel ?? 0;
  $: capacity = vaultConfig ? artifactCapacityForLevel(vaultConfig, vaultLevel) : 0;
  $: vaultCost =
    vaultConfig && vaultLevel < vaultConfig.maxLevel
      ? costForLevel(vaultConfig.baseCost, vaultConfig.costGrowth, vaultLevel)
      : null;
  $: vaultAffordable = vaultConfig
    ? canAffordNextLevel(
        vaultLevel,
        vaultConfig.maxLevel,
        vaultConfig.baseCost,
        vaultConfig.costGrowth,
        $playerStore?.credits ?? 0,
      )
    : false;
  $: equippedIds = $metaStore?.inventory.equippedArtifactIds ?? [];
  $: rows = artifacts.map((artifact): Row => {
    const owned = $metaStore?.ownedArtifactIds.includes(artifact.id) ?? false;
    const equipped = equippedIds.includes(artifact.id);
    return { artifact, owned, equipped };
  });

  function upgradeVault(): void {
    if (!vaultConfig || vaultCost === null) return;
    const doUpgrade = async () => {
      pendingVault = true;
      await purchaseArtifactVaultLevel(vaultConfig!);
      pendingVault = false;
    };
    purchaseConfirmStore.maybeConfirm(
      vaultCost,
      {
        title: 'Upgrade Vault',
        message: `Increase artifact capacity to ${capacity + (vaultConfig?.capacityPerLevel ?? 0)}?`,
        costLabel: `${vaultCost} Credits`,
      },
      doUpgrade,
    );
  }

  async function toggleEquip(row: Row): Promise<void> {
    pendingArtifact = row.artifact.id;
    if (row.equipped) {
      await unequipArtifact(row.artifact.id);
    } else {
      await equipArtifact(row.artifact.id, capacity);
    }
    pendingArtifact = null;
  }
</script>

<BaseSubPage
  title="Artifact Vault"
  hint="Increase equip capacity with Credits. Acquiring new artifacts beyond starters lands in Phase 6."
>
  <UpgradeRow
    title="Vault Capacity"
    meta="Capacity {capacity} (level {vaultLevel}{vaultConfig ? ` / ${vaultConfig.maxLevel}` : ''})"
    statusLabel={vaultCost === null ? 'MAX' : undefined}
    actionLabel={vaultCost !== null ? `${vaultCost} cr` : undefined}
    actionDisabled={vaultCost !== null && (!vaultAffordable || pendingVault)}
    actionTitle={vaultCost !== null && !vaultAffordable ? 'Not enough Credits' : undefined}
    on:action={upgradeVault}
  />

  {#each rows as row (row.artifact.id)}
    <UpgradeRow
      title={row.artifact.name}
      description={row.artifact.description}
      statusLabel={!row.owned ? 'NOT OWNED' : undefined}
      actionLabel={row.owned ? (row.equipped ? 'Unequip' : 'Equip') : undefined}
      actionDisabled={row.owned &&
        (pendingArtifact === row.artifact.id || (!row.equipped && equippedIds.length >= capacity))}
      actionTitle={row.owned && !row.equipped && equippedIds.length >= capacity
        ? `Max ${capacity} equipped`
        : undefined}
      on:action={() => toggleEquip(row)}
    />
  {/each}
</BaseSubPage>
