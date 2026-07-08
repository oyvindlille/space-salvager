<script lang="ts">
  import { loadGameConfig } from '$app/services/configService';
  import {
    artifactCapacityForLevel,
    equipArtifact,
    equipWeapon,
    getArtifactVaultConfig,
    getDrones,
    getWeaponUnlocks,
    unequipArtifact,
  } from '$app/services/metaProgressionService';
  import { metaStore } from '$app/stores/metaStore';
  import { playerStore } from '$app/stores/playerStore';
  import Button from '$app/ui/components/Button.svelte';
  import Card from '$app/ui/components/Card.svelte';
  import CurrencyBar from '$app/ui/components/CurrencyBar.svelte';
  import PageShell from '$app/ui/components/PageShell.svelte';
  import type {
    ArtifactConfig,
    ArtifactVaultConfig,
    DroneConfig,
    WeaponUnlockConfig,
  } from '$game/config/schemas';
  import { onMount } from 'svelte';

  type Filter = 'weapons' | 'artifacts' | 'drones' | 'skins';

  let filter: Filter = 'weapons';
  let weapons: WeaponUnlockConfig[] = [];
  let artifacts: ArtifactConfig[] = [];
  let drones: DroneConfig[] = [];
  let vaultConfig: ArtifactVaultConfig | null = null;
  let selectedId: string | null = null;

  onMount(async () => {
    const [unlocks, config, droneList, vault] = await Promise.all([
      getWeaponUnlocks(),
      loadGameConfig(),
      getDrones(),
      getArtifactVaultConfig(),
    ]);
    weapons = unlocks;
    artifacts = config.artifacts.all();
    drones = droneList;
    vaultConfig = vault;
  });

  $: capacity = vaultConfig
    ? artifactCapacityForLevel(vaultConfig, $playerStore?.artifactVaultLevel ?? 0)
    : 3;

  $: ownedWeaponIds = $metaStore?.inventory.ownedWeaponIds ?? [];
  $: equippedWeaponIds = $metaStore?.inventory.equippedWeaponIds ?? [];
  $: equippedArtifactIds = $metaStore?.inventory.equippedArtifactIds ?? [];
  $: ownedArtifactIds = $metaStore?.ownedArtifactIds ?? [];
  $: ownedDroneIds = $metaStore?.inventory.ownedDroneIds ?? [];
  $: ownedSkinIds = $metaStore?.inventory.ownedSkinIds ?? [];

  async function toggleWeaponEquip(id: string): Promise<void> {
    await equipWeapon(id);
  }

  async function toggleArtifact(id: string): Promise<void> {
    if (!vaultConfig) return;
    const cap = artifactCapacityForLevel(vaultConfig, $playerStore?.artifactVaultLevel ?? 0);
    if (equippedArtifactIds.includes(id)) {
      await unequipArtifact(id);
    } else if (equippedArtifactIds.length < cap) {
      await equipArtifact(id, cap);
    }
  }

  function selectItem(id: string): void {
    selectedId = selectedId === id ? null : id;
  }
</script>

<div class="page">
  <CurrencyBar />
  <PageShell title="Inventory">
    <div class="filters" role="tablist">
      {#each ['weapons', 'artifacts', 'drones', 'skins'] as f}
        <button
          role="tab"
          class="filter"
          class:active={filter === f}
          on:click={() => (filter = f as Filter)}
        >
          {f}
        </button>
      {/each}
    </div>

    <ul class="list">
      {#if filter === 'weapons'}
        {#each weapons as w (w.id)}
          {#if w.defaultOwned || ownedWeaponIds.includes(w.id)}
            <li>
              <button class="item" on:click={() => selectItem(w.id)}>
                <span class="name">{w.id.replace(/_/g, ' ')}</span>
                {#if equippedWeaponIds.includes(w.id)}
                  <span class="badge">Equipped</span>
                {/if}
              </button>
              {#if selectedId === w.id}
                <Card padding={true}>
                  <p>Starting weapon for your next run.</p>
                  {#if !equippedWeaponIds.includes(w.id)}
                    <Button on:click={() => toggleWeaponEquip(w.id)}>Equip</Button>
                  {/if}
                </Card>
              {/if}
            </li>
          {/if}
        {/each}
      {:else if filter === 'artifacts'}
        {#each artifacts as a (a.id)}
          {#if ownedArtifactIds.includes(a.id)}
            <li>
              <button class="item" on:click={() => selectItem(a.id)}>
                <span class="name">{a.name}</span>
                {#if equippedArtifactIds.includes(a.id)}
                  <span class="badge">Equipped</span>
                {/if}
              </button>
              {#if selectedId === a.id}
                <Card padding={true}>
                  <p>{a.description}</p>
                  <Button
                    disabled={!equippedArtifactIds.includes(a.id) &&
                      equippedArtifactIds.length >= capacity}
                    title={equippedArtifactIds.length >= capacity &&
                    !equippedArtifactIds.includes(a.id)
                      ? `Max ${capacity} artifacts equipped (upgrade Vault for more)`
                      : undefined}
                    on:click={() => toggleArtifact(a.id)}
                  >
                    {equippedArtifactIds.includes(a.id) ? 'Unequip' : 'Equip'}
                  </Button>
                </Card>
              {/if}
            </li>
          {/if}
        {/each}
      {:else if filter === 'drones'}
        {#each drones as d (d.id)}
          {#if ownedDroneIds.includes(d.id)}
            <li>
              <button class="item" on:click={() => selectItem(d.id)}>
                <span class="name">{d.id.replace(/_/g, ' ')}</span>
                <span class="badge">Owned</span>
              </button>
              {#if selectedId === d.id}
                <Card padding={true}>
                  <p>Deploys automatically as a companion weapon each run.</p>
                </Card>
              {/if}
            </li>
          {/if}
        {/each}
        {#if ownedDroneIds.length === 0}
          <p class="empty">No drones owned — unlock in Drone Bay.</p>
        {/if}
      {:else if ownedSkinIds.length === 0}
        <p class="empty">No skins owned — available in Shop (Phase 6).</p>
      {/if}
    </ul>
  </PageShell>
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .filters {
    display: flex;
    gap: 6px;
    margin-bottom: 16px;
    flex-wrap: wrap;
  }

  .filter {
    padding: 8px 14px;
    border-radius: 999px;
    border: 1px solid rgba(255, 255, 255, 0.15);
    background: transparent;
    color: #99a;
    font-size: 13px;
    cursor: pointer;
    text-transform: capitalize;
    min-height: 36px;
  }

  .filter.active {
    background: rgba(102, 204, 255, 0.15);
    color: #66ccff;
    border-color: #66ccff;
  }

  .list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .item {
    width: 100%;
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 12px 14px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.1);
    background: rgba(255, 255, 255, 0.05);
    color: #fff;
    cursor: pointer;
    min-height: 44px;
    text-align: left;
  }

  .name {
    text-transform: capitalize;
    font-weight: 600;
  }

  .badge {
    font-size: 11px;
    color: #7dffb0;
    text-transform: uppercase;
  }

  .empty {
    opacity: 0.6;
    font-size: 13px;
    text-align: center;
    padding: 24px;
  }

  li :global(.card) {
    margin-top: 6px;
  }

  li :global(.card p) {
    margin: 0 0 10px;
    font-size: 13px;
    opacity: 0.8;
  }
</style>
