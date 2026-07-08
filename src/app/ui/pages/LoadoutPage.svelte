<script lang="ts">
  import { loadGameConfig } from '$app/services/configService';
  import { commandBridge } from '$app/services/gameBridge';
  import {
      artifactCapacityForLevel,
      equipArtifact,
      equipWeapon,
      getArtifactVaultConfig,
      getWeaponUnlocks,
      resolveMetaStatModifiers,
      resolveOwnedDroneWeaponIds,
      unequipArtifact,
  } from '$app/services/metaProgressionService';
  import { navigate } from '$app/services/router';
  import { gameSessionStore } from '$app/stores/gameSessionStore';
  import { metaStore } from '$app/stores/metaStore';
  import { playerStore } from '$app/stores/playerStore';
  import Button from '$app/ui/components/Button.svelte';
  import Card from '$app/ui/components/Card.svelte';
  import CurrencyBar from '$app/ui/components/CurrencyBar.svelte';
  import PageShell from '$app/ui/components/PageShell.svelte';
  import type {
      ArtifactConfig,
      ArtifactVaultConfig,
      WeaponUnlockConfig,
  } from '$game/config/schemas';
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';

  let weapons: WeaponUnlockConfig[] = [];
  let artifacts: ArtifactConfig[] = [];
  let vaultConfig: ArtifactVaultConfig | null = null;
  let selectedWeaponId: string | null = null;
  let pending = false;

  onMount(async () => {
    const [unlocks, config, vault] = await Promise.all([
      getWeaponUnlocks(),
      loadGameConfig(),
      getArtifactVaultConfig(),
    ]);
    weapons = unlocks;
    artifacts = config.artifacts.all();
    vaultConfig = vault;

    const inventory = get(metaStore)?.inventory;
    const ownedIds = inventory?.ownedWeaponIds ?? [];
    const defaultWeapon = unlocks.find((w) => w.defaultOwned)?.id ?? unlocks[0]?.id;
    selectedWeaponId =
      inventory?.equippedWeaponIds[0] ??
      (defaultWeapon &&
      (unlocks.find((w) => w.id === defaultWeapon)?.defaultOwned ||
        ownedIds.includes(defaultWeapon))
        ? defaultWeapon
        : null);
  });

  $: capacity = vaultConfig
    ? artifactCapacityForLevel(vaultConfig, $playerStore?.artifactVaultLevel ?? 0)
    : 3;

  $: ownedWeaponIds = $metaStore?.inventory.ownedWeaponIds ?? [];
  $: equippedArtifactIds = $metaStore?.inventory.equippedArtifactIds ?? [];
  $: ownedArtifactIds = $metaStore?.ownedArtifactIds ?? [];

  $: availableWeapons = weapons.filter((w) => w.defaultOwned || ownedWeaponIds.includes(w.id));

  async function selectWeapon(id: string): Promise<void> {
    selectedWeaponId = id;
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

  async function startRun(): Promise<void> {
    if (!selectedWeaponId) return;
    pending = true;
    const inventory = get(metaStore)?.inventory;
    const [metaStatModifiers, droneWeaponIds] = await Promise.all([
      resolveMetaStatModifiers(),
      resolveOwnedDroneWeaponIds(),
    ]);
    gameSessionStore.startRun();
    const equippedSkinId = inventory?.equippedSkinIds?.[0] ?? 'skin_default';
    commandBridge.emit('start-run', {
      loadoutWeaponId: selectedWeaponId,
      artifactIds: inventory?.equippedArtifactIds,
      metaStatModifiers,
      droneWeaponIds,
      skinId: equippedSkinId,
    });
    pending = false;
  }

  function back(): void {
    navigate('/');
  }
</script>

<div class="page">
  <CurrencyBar />
  <PageShell title="Loadout">
    <section>
      <h2>Weapon</h2>
      <div class="grid">
        {#each availableWeapons as weapon (weapon.id)}
          <button
            class="select-card"
            class:selected={selectedWeaponId === weapon.id}
            on:click={() => selectWeapon(weapon.id)}
          >
            <span class="name">{weapon.id.replace(/_/g, ' ')}</span>
          </button>
        {/each}
      </div>
    </section>

    <section>
      <h2>Artifacts ({equippedArtifactIds.length}/{capacity})</h2>
      <div class="grid">
        {#each artifacts as artifact (artifact.id)}
          {#if ownedArtifactIds.includes(artifact.id)}
            <button
              class="select-card"
              class:selected={equippedArtifactIds.includes(artifact.id)}
              disabled={!equippedArtifactIds.includes(artifact.id) &&
                equippedArtifactIds.length >= capacity}
              title={equippedArtifactIds.length >= capacity &&
              !equippedArtifactIds.includes(artifact.id)
                ? `Max ${capacity} artifacts equipped`
                : undefined}
              on:click={() => toggleArtifact(artifact.id)}
            >
              <span class="name">{artifact.name}</span>
              <span class="desc">{artifact.description}</span>
            </button>
          {/if}
        {/each}
      </div>
    </section>

    {#if ($metaStore?.inventory.ownedDroneIds.length ?? 0) > 0}
      <section>
        <h2>Drones</h2>
        <Card>
          <p class="drone-note">
            {$metaStore?.inventory.ownedDroneIds.length} companion drone(s) will deploy automatically.
          </p>
        </Card>
      </section>
    {/if}

    <div class="actions">
      <Button variant="secondary" on:click={back}>Back</Button>
      <Button
        variant="primary"
        fullWidth
        disabled={!selectedWeaponId || pending}
        on:click={startRun}
      >
        Start Run
      </Button>
    </div>
  </PageShell>
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  section {
    margin-bottom: 20px;
  }

  h2 {
    margin: 0 0 10px;
    font-size: 15px;
    opacity: 0.85;
  }

  .grid {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .select-card {
    text-align: left;
    padding: 12px 14px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.12);
    background: rgba(255, 255, 255, 0.05);
    color: #fff;
    cursor: pointer;
    min-height: 44px;
  }

  .select-card.selected {
    border-color: #66ccff;
    background: rgba(102, 204, 255, 0.12);
  }

  .select-card:disabled {
    opacity: 0.45;
    cursor: not-allowed;
  }

  .name {
    display: block;
    font-weight: 600;
    text-transform: capitalize;
  }

  .desc {
    display: block;
    font-size: 12px;
    opacity: 0.7;
    margin-top: 4px;
  }

  .drone-note {
    margin: 0;
    font-size: 13px;
    opacity: 0.8;
  }

  .actions {
    display: flex;
    gap: 10px;
    margin-top: 8px;
  }
</style>
