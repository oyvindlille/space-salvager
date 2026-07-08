<script lang="ts">
  import {
      initBackendServices,
      registerCloudSyncLifecycleHooks,
  } from '$app/services/backendOrchestrator';
  import { commandBridge, eventBridge } from '$app/services/gameBridge';
  import { computeAndGrantIdleRewards } from '$app/services/idleRewardService';
  import { initRouter, navigate, showTabBar } from '$app/services/router';
  import { initRunResultService } from '$app/services/runResultService';
  import { initSaveOrchestrator } from '$app/services/saveOrchestrator';
  import { initStatsTracker } from '$app/services/statsTracker';
  import { gameSessionStore } from '$app/stores/gameSessionStore';
  import { navigationStore } from '$app/stores/navigationStore';
  import PhaserHost from '$app/ui/PhaserHost.svelte';
  import Router from '$app/ui/components/Router.svelte';
  import TabBar from '$app/ui/components/TabBar.svelte';
  import CloudSaveConflictDialog from '$app/ui/dialogs/CloudSaveConflictDialog.svelte';
  import ExtraLifeDialog from '$app/ui/dialogs/ExtraLifeDialog.svelte';
  import OfflineRewardDialog from '$app/ui/dialogs/OfflineRewardDialog.svelte';
  import PurchaseConfirmDialog from '$app/ui/dialogs/PurchaseConfirmDialog.svelte';
  import RestorePurchasesResultDialog from '$app/ui/dialogs/RestorePurchasesResultDialog.svelte';
  import UpgradeChoiceDialog from '$app/ui/dialogs/UpgradeChoiceDialog.svelte';
  import RunPage from '$app/ui/pages/RunPage.svelte';
  import RunSummaryPage from '$app/ui/pages/RunSummaryPage.svelte';
  import { onMount } from 'svelte';

  $: path = $navigationStore.path;
  $: tabBarVisible = $gameSessionStore.screen === 'idle' && showTabBar(path) && path !== '/loadout';

  onMount(() => {
    initRouter();

    void initSaveOrchestrator().then(async () => {
      registerCloudSyncLifecycleHooks();
      await initBackendServices();
      const reward = await computeAndGrantIdleRewards();
      if (reward && (reward.creditsEarned > 0 || reward.researchEarned > 0)) {
        gameSessionStore.setOfflineReward(reward);
      }
    });

    initRunResultService();
    initStatsTracker();

    const offLevelUp = eventBridge.on('level-up', ({ choices }) => {
      gameSessionStore.setLevelUpChoices(choices);
    });

    const offRunEnded = eventBridge.on('run-ended', (summary) => {
      gameSessionStore.endRun(summary);
    });

    const offBossSpawned = eventBridge.on('boss-spawned', ({ name }) => {
      gameSessionStore.setBossIntro({ name });
      setTimeout(() => gameSessionStore.setBossIntro(null), 2200);
    });

    const offExtraLife = eventBridge.on('extra-life-offered', () => {
      gameSessionStore.setExtraLifeOffer(true);
    });

    return () => {
      offLevelUp();
      offRunEnded();
      offBossSpawned();
      offExtraLife();
    };
  });

  function chooseUpgrade(upgradeId: string): void {
    gameSessionStore.setLevelUpChoices(null);
    commandBridge.emit('select-upgrade', { upgradeId });
  }

  function continueFromSummary(): void {
    gameSessionStore.returnToMenu();
    navigate('/');
  }
</script>

<div class="portrait-viewport">
  <div class="phaser-layer" class:running={$gameSessionStore.screen === 'run'}>
    <PhaserHost />
  </div>

  {#if $gameSessionStore.screen === 'idle'}
    <div class="shell">
      <Router />
      {#if tabBarVisible}
        <TabBar />
      {/if}
    </div>
  {:else if $gameSessionStore.screen === 'run'}
    <RunPage />
  {:else if $gameSessionStore.screen === 'summary' && $gameSessionStore.lastSummary}
    <RunSummaryPage summary={$gameSessionStore.lastSummary} onContinue={continueFromSummary} />
  {/if}

  {#if $gameSessionStore.levelUpChoices}
    <UpgradeChoiceDialog choices={$gameSessionStore.levelUpChoices} onChoose={chooseUpgrade} />
  {/if}

  {#if $gameSessionStore.extraLifeOffer}
    <ExtraLifeDialog />
  {/if}

  {#if $gameSessionStore.offlineReward}
    <OfflineRewardDialog
      result={$gameSessionStore.offlineReward}
      onClose={() => gameSessionStore.setOfflineReward(null)}
    />
  {/if}

  <PurchaseConfirmDialog />
  <RestorePurchasesResultDialog />
  <CloudSaveConflictDialog />
</div>

<style>
  .portrait-viewport {
    position: relative;
  }

  .phaser-layer {
    position: absolute;
    inset: 0;
    visibility: hidden;
    pointer-events: none;
  }

  .phaser-layer.running {
    visibility: visible;
    pointer-events: auto;
  }

  .shell {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    background: #05050a;
    z-index: 5;
  }

  .shell :global(> :first-child) {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
</style>
