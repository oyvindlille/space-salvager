<script lang="ts">
  import { onMount } from 'svelte';
  import { get } from 'svelte/store';
  import PhaserHost from '$app/ui/PhaserHost.svelte';
  import Hud from '$app/ui/components/Hud.svelte';
  import UpgradeChoiceDialog from '$app/ui/dialogs/UpgradeChoiceDialog.svelte';
  import RunSummaryPage from '$app/ui/pages/RunSummaryPage.svelte';
  import { initSaveOrchestrator } from '$app/services/saveOrchestrator';
  import { initRunResultService } from '$app/services/runResultService';
  import { metaStore } from '$app/stores/metaStore';
  import {
    commandBridge,
    eventBridge,
    type RunEndedPayload,
    type UpgradeChoice,
  } from '$app/services/gameBridge';

  type Screen = 'menu' | 'run' | 'summary';
  let screen: Screen = 'menu';
  let levelUpChoices: UpgradeChoice[] | null = null;
  let lastSummary: RunEndedPayload | null = null;

  onMount(() => {
    void initSaveOrchestrator();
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

  function startRun(): void {
    lastSummary = null;
    screen = 'run';
    // Real weapon/artifact loadout selection lands with Phase 5's Loadout page — for now, equip
    // whatever the Inventory record already has equipped (seeded with starter artifacts on first
    // launch, see `createDefaultInventoryRecord`).
    const artifactIds = get(metaStore)?.inventory.equippedArtifactIds;
    commandBridge.emit('start-run', { artifactIds });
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
  {#if screen === 'menu'}
    <!-- Stopgap start button — real Main Menu lands in Phase 5. -->
    <div class="menu-overlay">
      <button on:click={startRun}>Start Run</button>
    </div>
  {/if}
  {#if screen === 'summary' && lastSummary}
    <RunSummaryPage summary={lastSummary} onContinue={() => (screen = 'menu')} />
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
</style>
