<script lang="ts">
  import { loadGameConfig } from '$app/services/configService';
  import {
      artifactCapacityForLevel,
      equipArtifact,
      equipSkin,
      equipWeapon,
      getArtifactVaultConfig,
      getDrones,
      getWeaponUnlocks,
      unequipArtifact,
  } from '$app/services/metaProgressionService';
  import { metaStore } from '$app/stores/metaStore';
  import { playerStore } from '$app/stores/playerStore';
  import BottomSheet from '$app/ui/components/BottomSheet.svelte';
  import Button from '$app/ui/components/Button.svelte';
  import CurrencyBar from '$app/ui/components/CurrencyBar.svelte';
  import PageShell from '$app/ui/components/PageShell.svelte';
  import type {
      ArtifactConfig,
      ArtifactVaultConfig,
      DroneConfig,
      SkinConfig,
      WeaponConfig,
      WeaponUnlockConfig,
  } from '$game/config/schemas';
  import { onMount } from 'svelte';

  type Filter = 'weapons' | 'artifacts' | 'drones' | 'skins';

  type SelectedItem =
    | { kind: 'weapon'; config: WeaponUnlockConfig; weapon: WeaponConfig | undefined }
    | { kind: 'artifact'; config: ArtifactConfig }
    | { kind: 'drone'; config: DroneConfig }
    | { kind: 'skin'; config: SkinConfig };

  let filter: Filter = 'weapons';
  let weapons: WeaponUnlockConfig[] = [];
  let weaponConfigs = new Map<string, WeaponConfig>();
  let artifacts: ArtifactConfig[] = [];
  let drones: DroneConfig[] = [];
  let skins: SkinConfig[] = [];
  let vaultConfig: ArtifactVaultConfig | null = null;
  let selected: SelectedItem | null = null;

  onMount(async () => {
    const [unlocks, config, droneList, vault] = await Promise.all([
      getWeaponUnlocks(),
      loadGameConfig(),
      getDrones(),
      getArtifactVaultConfig(),
    ]);
    weapons = unlocks;
    weaponConfigs = new Map(config.weapons.all().map((w) => [w.id, w]));
    artifacts = config.artifacts.all();
    drones = droneList;
    skins = config.skins.all();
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
  $: equippedSkinIds = $metaStore?.inventory.equippedSkinIds ?? [];

  $: sheetTitle = selected
    ? selected.kind === 'weapon'
      ? (selected.weapon?.name ?? selected.config.id.replace(/_/g, ' '))
      : selected.config.name
    : '';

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

  function openWeapon(w: WeaponUnlockConfig): void {
    selected = { kind: 'weapon', config: w, weapon: weaponConfigs.get(w.id) };
  }

  function openArtifact(a: ArtifactConfig): void {
    selected = { kind: 'artifact', config: a };
  }

  function openDrone(d: DroneConfig): void {
    selected = { kind: 'drone', config: d };
  }

  function openSkin(s: SkinConfig): void {
    selected = { kind: 'skin', config: s };
  }

  async function equipSelectedSkin(): Promise<void> {
    if (selected?.kind !== 'skin') return;
    await equipSkin(selected.config.id);
  }

  function closeSheet(): void {
    selected = null;
  }

  function equipSelectedWeapon(): void {
    if (selected?.kind !== 'weapon') return;
    void toggleWeaponEquip(selected.config.id);
  }

  function toggleSelectedArtifact(): void {
    if (selected?.kind !== 'artifact') return;
    void toggleArtifact(selected.config.id);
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
              <button class="item" on:click={() => openWeapon(w)}>
                <span class="name">{weaponConfigs.get(w.id)?.name ?? w.id.replace(/_/g, ' ')}</span>
                {#if equippedWeaponIds.includes(w.id)}
                  <span class="badge">Equipped</span>
                {/if}
              </button>
            </li>
          {/if}
        {/each}
      {:else if filter === 'artifacts'}
        {#each artifacts as a (a.id)}
          {#if ownedArtifactIds.includes(a.id)}
            <li>
              <button class="item" on:click={() => openArtifact(a)}>
                <span class="name">{a.name}</span>
                {#if equippedArtifactIds.includes(a.id)}
                  <span class="badge">Equipped</span>
                {/if}
              </button>
            </li>
          {/if}
        {/each}
      {:else if filter === 'drones'}
        {#each drones as d (d.id)}
          {#if ownedDroneIds.includes(d.id)}
            <li>
              <button class="item" on:click={() => openDrone(d)}>
                <span class="name">{d.name}</span>
                <span class="badge">Owned</span>
              </button>
            </li>
          {/if}
        {/each}
        {#if ownedDroneIds.length === 0}
          <p class="empty">No drones owned — unlock in Drone Bay.</p>
        {/if}
      {:else if filter === 'skins'}
        {#each skins as s (s.id)}
          {#if s.defaultOwned || ownedSkinIds.includes(s.id)}
            <li>
              <button class="item" on:click={() => openSkin(s)}>
                <span class="name">{s.name}</span>
                {#if equippedSkinIds.includes(s.id)}
                  <span class="badge">Equipped</span>
                {/if}
              </button>
            </li>
          {/if}
        {/each}
        {#if skins.filter((s) => s.defaultOwned || ownedSkinIds.includes(s.id)).length === 0}
          <p class="empty">No skins owned — available in Shop.</p>
        {/if}
      {/if}
    </ul>
  </PageShell>
</div>

<BottomSheet open={selected !== null} title={sheetTitle} on:close={closeSheet}>
  {#if selected?.kind === 'weapon'}
    <p class="desc">Starting weapon for your next run.</p>
    {#if selected.weapon}
      <dl class="stats">
        <dt>Type</dt>
        <dd>{selected.weapon.type}</dd>
        <dt>Damage</dt>
        <dd>{selected.weapon.damage}</dd>
        <dt>Cooldown</dt>
        <dd>{(selected.weapon.cooldownMs / 1000).toFixed(1)}s</dd>
        <dt>Max Level</dt>
        <dd>{selected.weapon.maxLevel}</dd>
      </dl>
    {/if}
    <div class="sheet-actions">
      {#if equippedWeaponIds.includes(selected.config.id)}
        <p class="status equipped">Currently equipped</p>
      {:else}
        <Button on:click={equipSelectedWeapon}>Equip</Button>
      {/if}
    </div>
  {:else if selected?.kind === 'artifact'}
    <p class="desc">{selected.config.description}</p>
    <ul class="effects">
      {#each selected.config.effects as effect}
        <li>
          {#if effect.kind === 'statModifier'}
            {effect.stat} ({effect.modifierType === 'percent' ? `${Math.round(effect.amount * 100)}%` : effect.amount})
          {:else}
            {effect.kind}
          {/if}
        </li>
      {/each}
    </ul>
    <div class="sheet-actions">
      <Button
        disabled={!equippedArtifactIds.includes(selected.config.id) &&
          equippedArtifactIds.length >= capacity}
        title={equippedArtifactIds.length >= capacity &&
        !equippedArtifactIds.includes(selected.config.id)
          ? `Max ${capacity} artifacts equipped (upgrade Vault for more)`
          : undefined}
        on:click={toggleSelectedArtifact}
      >
        {equippedArtifactIds.includes(selected.config.id) ? 'Unequip' : 'Equip'}
      </Button>
    </div>
  {:else if selected?.kind === 'drone'}
    <p class="desc">{selected.config.description}</p>
    <dl class="stats">
      <dt>Weapon</dt>
      <dd>{selected.config.weaponId.replace(/_/g, ' ')}</dd>
    </dl>
    <p class="status">Deploys automatically as a companion weapon each run.</p>
  {:else if selected?.kind === 'skin'}
    <p class="desc">{selected.config.description}</p>
    <p class="swatch" style:background={selected.config.shipTint}>Hull preview</p>
    <div class="sheet-actions">
      {#if equippedSkinIds.includes(selected.config.id)}
        <p class="status equipped">Currently equipped</p>
      {:else}
        <Button on:click={equipSelectedSkin}>Equip</Button>
      {/if}
    </div>
  {/if}
</BottomSheet>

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

  .desc {
    margin: 0 0 12px;
    opacity: 0.85;
  }

  .stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
    margin: 0 0 12px;
  }

  dt {
    opacity: 0.65;
    font-size: 13px;
  }

  dd {
    margin: 0;
    text-align: right;
    font-weight: 600;
  }

  .effects {
    margin: 0;
    padding-left: 18px;
    opacity: 0.8;
    font-size: 13px;
  }

  .status {
    margin: 0;
    font-size: 13px;
    opacity: 0.75;
    text-align: center;
  }

  .status.equipped {
    color: #7dffb0;
  }

  .sheet-actions {
    margin-top: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .swatch {
    height: 40px;
    border-radius: 8px;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 12px;
    color: #fff;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.6);
    margin-bottom: 8px;
  }
</style>
