<script lang="ts">
  import { navigate } from '$app/services/router';
  import { navigationStore, pathForTab, type TabId } from '$app/stores/navigationStore';

  const tabs: { id: TabId; label: string }[] = [
    { id: 'play', label: 'Play' },
    { id: 'base', label: 'Base' },
    { id: 'shop', label: 'Shop' },
    { id: 'inventory', label: 'Inventory' },
    { id: 'settings', label: 'Settings' },
  ];

  $: activePath = $navigationStore.path;

  function selectTab(tab: TabId): void {
    navigate(pathForTab(tab));
  }
</script>

<nav class="tab-bar" aria-label="Main navigation">
  {#each tabs as tab (tab.id)}
    <button
      class="tab"
      class:active={pathForTab(tab.id) === activePath}
      on:click={() => selectTab(tab.id)}
    >
      {tab.label}
    </button>
  {/each}
</nav>

<style>
  .tab-bar {
    display: flex;
    border-top: 1px solid rgba(255, 255, 255, 0.1);
    background: #0a0a12;
    padding-bottom: env(safe-area-inset-bottom);
    flex-shrink: 0;
  }

  .tab {
    flex: 1;
    min-height: 52px;
    border: none;
    background: transparent;
    color: #889;
    font-size: 12px;
    font-weight: 600;
    cursor: pointer;
    padding: 8px 4px;
  }

  .tab.active {
    color: #66ccff;
  }
</style>
