<script lang="ts">
  import { onMount } from 'svelte';
  import { playerStore } from '$app/stores/playerStore';
  import { metaStore } from '$app/stores/metaStore';
  import { loadGameConfig } from '$app/services/configService';
  import {
    getArtifactVaultConfig,
    artifactCapacityForLevel,
    purchaseArtifactVaultLevel,
    equipArtifact,
    unequipArtifact,
  } from '$app/services/metaProgressionService';
  import { costForLevel, canAffordNextLevel } from '$game/economy/costCurve';
  import type { ArtifactConfig, ArtifactVaultConfig } from '$game/config/schemas';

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

  // See HangarPage's comment on why vault stats and per-artifact rows are computed as single
  // reactive blocks rather than template-level helper function calls.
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

  async function upgradeVault(): Promise<void> {
    if (!vaultConfig) return;
    pendingVault = true;
    await purchaseArtifactVaultLevel(vaultConfig);
    pendingVault = false;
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

<div class="page">
  <h2>Artifact Vault</h2>
  <p class="hint">
    Equip up to {capacity} artifacts at once. Increase capacity with Credits. (Acquiring new artifacts
    beyond the two starters isn't implemented yet — see plan.md's Phase 4 notes.)
  </p>
  <div class="vault-upgrade">
    <span
      >Capacity {capacity} (vault level {vaultLevel}{vaultConfig
        ? ` / ${vaultConfig.maxLevel}`
        : ''})</span
    >
    {#if vaultCost === null}
      <span class="maxed">MAX</span>
    {:else}
      <button disabled={!vaultAffordable || pendingVault} on:click={upgradeVault}>
        {vaultCost} cr
      </button>
    {/if}
  </div>
  <ul class="node-list">
    {#each rows as row (row.artifact.id)}
      <li class="node">
        <div class="node-info">
          <strong>{row.artifact.name}</strong>
          <span class="desc">{row.artifact.description}</span>
        </div>
        {#if !row.owned}
          <span class="maxed">NOT OWNED</span>
        {:else}
          <button
            disabled={pendingArtifact === row.artifact.id ||
              (!row.equipped && equippedIds.length >= capacity)}
            on:click={() => toggleEquip(row)}
          >
            {row.equipped ? 'Unequip' : 'Equip'}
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
  .vault-upgrade {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: rgba(102, 204, 255, 0.12);
    border-radius: 8px;
    padding: 10px 14px;
    margin-bottom: 16px;
    font-size: 13px;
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
