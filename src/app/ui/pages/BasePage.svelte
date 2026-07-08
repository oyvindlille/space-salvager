<script lang="ts">
  import { navigationStore } from '$app/stores/navigationStore';
  import BaseTabStrip from '$app/ui/components/BaseTabStrip.svelte';
  import CurrencyBar from '$app/ui/components/CurrencyBar.svelte';
  import ArtifactVaultPage from './ArtifactVaultPage.svelte';
  import CrewPage from './CrewPage.svelte';
  import DroneBayPage from './DroneBayPage.svelte';
  import HangarPage from './HangarPage.svelte';
  import PrestigePage from './PrestigePage.svelte';
  import ResearchLabPage from './ResearchLabPage.svelte';
  import WeaponLabPage from './WeaponLabPage.svelte';

  $: tab = $navigationStore.baseTab;
</script>

<div class="page">
  <CurrencyBar />
  <BaseTabStrip />
  <div class="content">
    {#if tab === 'hangar'}
      <HangarPage />
    {:else if tab === 'research'}
      <ResearchLabPage />
    {:else if tab === 'drones'}
      <DroneBayPage />
    {:else if tab === 'weapons'}
      <WeaponLabPage />
    {:else if tab === 'artifacts'}
      <ArtifactVaultPage />
    {:else if tab === 'crew'}
      <CrewPage />
    {:else if tab === 'prestige'}
      <PrestigePage />
    {/if}
  </div>
</div>

<style>
  .page {
    display: flex;
    flex-direction: column;
    height: 100%;
  }

  .content {
    flex: 1;
    min-height: 0;
    overflow: hidden;
  }
</style>
