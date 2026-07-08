<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import PhaserHost from '$app/ui/PhaserHost.svelte';
  import Hud from '$app/ui/components/Hud.svelte';
  import UpgradeChoiceDialog from '$app/ui/dialogs/UpgradeChoiceDialog.svelte';
  import OfflineRewardDialog from '$app/ui/dialogs/OfflineRewardDialog.svelte';
  import RunSummaryPage from '$app/ui/pages/RunSummaryPage.svelte';
  import HangarPage from '$app/ui/pages/HangarPage.svelte';
  import ResearchLabPage from '$app/ui/pages/ResearchLabPage.svelte';
  import DroneBayPage from '$app/ui/pages/DroneBayPage.svelte';
  import WeaponLabPage from '$app/ui/pages/WeaponLabPage.svelte';
  import ArtifactVaultPage from '$app/ui/pages/ArtifactVaultPage.svelte';
  import CrewPage from '$app/ui/pages/CrewPage.svelte';
  import PrestigePage from '$app/ui/pages/PrestigePage.svelte';
  import { initSaveOrchestrator } from '$app/services/saveOrchestrator';
  import { initRunResultService } from '$app/services/runResultService';
  import { computeAndGrantIdleRewards } from '$app/services/idleRewardService';
  import {
    resolveMetaStatModifiers,
    resolveOwnedDroneWeaponIds,
  } from '$app/services/metaProgressionService';
  import { metaStore } from '$app/stores/metaStore';
  import {
    commandBridge,
    eventBridge,
    type RunEndedPayload,
    type UpgradeChoice,
  } from '$app/services/gameBridge';
  import type { IdleRewardResult } from '$game/economy/idleRewards';

  type Screen = 'menu' | 'run' | 'summary' | 'base';
  type BaseTab = 'hangar' | 'research' | 'drones' | 'weapons' | 'artifacts' | 'crew' | 'prestige';

  let screen: Screen = 'menu';
  let baseTab: BaseTab = 'hangar';
  let levelUpChoices: UpgradeChoice[] | null = null;
  let lastSummary: RunEndedPayload | null = null;
  let offlineReward: IdleRewardResult | null = null;

  onMount(() => {
    void initSaveOrchestrator().then(async () => {
      offlineReward = await computeAndGrantIdleRewards();
    });
    initRunResultService();

    eventBridge.on('level-up', ({ choices }) => {
      levelUpChoices = choices;
    });
    eventBridge.on('run-ended', (summary) => {
      levelUpChoices = null;
      lastSummary = summary;
      screen = 'summary';
    });
  });

  async function startRun(): Promise<void> {
    lastSummary = null;
    screen = 'run';
    // Real weapon loadout selection UI lands with Phase 5's Loadout page — for now, equip whatever
    // the Inventory record already has equipped/owned (Weapon Lab/Artifact Vault write these).
    const inventory = get(metaStore)?.inventory;
    const [metaStatModifiers, droneWeaponIds] = await Promise.all([
      resolveMetaStatModifiers(),
      resolveOwnedDroneWeaponIds(),
    ]);
    commandBridge.emit('start-run', {
      loadoutWeaponId: inventory?.equippedWeaponIds[0],
      artifactIds: inventory?.equippedArtifactIds,
      metaStatModifiers,
      droneWeaponIds,
    });
  }

  function chooseUpgrade(upgradeId: string): void {
    levelUpChoices = null;
    commandBridge.emit('select-upgrade', { upgradeId });
  }
</script>

<div class="portrait-viewport">
  <PhaserHost />
  {#if screen === 'run'}
    <Hud />
  {/if}
  {#if levelUpChoices}
    <UpgradeChoiceDialog choices={levelUpChoices} onChoose={chooseUpgrade} />
  {/if}
  {#if offlineReward}
    <OfflineRewardDialog result={offlineReward} onClose={() => (offlineReward = null)} />
  {/if}
  {#if screen === 'menu'}
    <!-- Stopgap main menu — real navigation shell lands in Phase 5. -->
    <div class="menu-overlay">
      <div class="menu-stack">
        <button on:click={startRun}>Start Run</button>
        <button class="secondary" on:click={() => (screen = 'base')}>Base</button>
      </div>
    </div>
  {/if}
  {#if screen === 'summary' && lastSummary}
    <RunSummaryPage summary={lastSummary} onContinue={() => (screen = 'menu')} />
  {/if}
  {#if screen === 'base'}
    <div class="base-shell">
      <nav class="base-tabs">
        <button class:active={baseTab === 'hangar'} on:click={() => (baseTab = 'hangar')}
          >Hangar</button
        >
        <button class:active={baseTab === 'research'} on:click={() => (baseTab = 'research')}
          >Research</button
        >
        <button class:active={baseTab === 'drones'} on:click={() => (baseTab = 'drones')}
          >Drones</button
        >
        <button class:active={baseTab === 'weapons'} on:click={() => (baseTab = 'weapons')}
          >Weapons</button
        >
        <button class:active={baseTab === 'artifacts'} on:click={() => (baseTab = 'artifacts')}
          >Artifacts</button
        >
        <button class:active={baseTab === 'crew'} on:click={() => (baseTab = 'crew')}>Crew</button>
        <button class:active={baseTab === 'prestige'} on:click={() => (baseTab = 'prestige')}
          >Prestige</button
        >
      </nav>
      <div class="base-content">
        {#if baseTab === 'hangar'}
          <HangarPage />
        {:else if baseTab === 'research'}
          <ResearchLabPage />
        {:else if baseTab === 'drones'}
          <DroneBayPage />
        {:else if baseTab === 'weapons'}
          <WeaponLabPage />
        {:else if baseTab === 'artifacts'}
          <ArtifactVaultPage />
        {:else if baseTab === 'crew'}
          <CrewPage />
        {:else if baseTab === 'prestige'}
          <PrestigePage />
        {/if}
      </div>
      <button class="back" on:click={() => (screen = 'menu')}>Back to Menu</button>
    </div>
  {/if}
</div>

<style>
  .menu-overlay {
    position: absolute;
    inset: 0;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .menu-stack {
    display: flex;
    flex-direction: column;
    gap: 10px;
    width: min(80%, 260px);
  }

  .menu-overlay button {
    padding: 14px 32px;
    border-radius: 8px;
    border: none;
    background: #66ccff;
    color: #05050a;
    font-weight: 600;
    font-size: 16px;
    cursor: pointer;
  }

  .menu-overlay button.secondary {
    background: rgba(255, 255, 255, 0.15);
    color: #fff;
  }

  .base-shell {
    position: absolute;
    inset: 0;
    background: #05050a;
    display: flex;
    flex-direction: column;
  }

  .base-tabs {
    display: flex;
    overflow-x: auto;
    gap: 4px;
    padding: 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    flex-shrink: 0;
  }

  .base-tabs button {
    flex-shrink: 0;
    padding: 8px 12px;
    border-radius: 6px;
    border: none;
    background: transparent;
    color: #99a;
    font-size: 13px;
    cursor: pointer;
  }

  .base-tabs button.active {
    background: rgba(102, 204, 255, 0.2);
    color: #66ccff;
    font-weight: 600;
  }

  .base-content {
    flex: 1;
    overflow: hidden;
  }

  .base-shell .back {
    flex-shrink: 0;
    padding: 12px;
    border: none;
    background: rgba(255, 255, 255, 0.08);
    color: #fff;
    cursor: pointer;
  }
</style>
