<script lang="ts">
  import { navigationStore, type BaseTabId } from '$app/stores/navigationStore';

  const tabs: { id: BaseTabId; label: string }[] = [
    { id: 'hangar', label: 'Hangar' },
    { id: 'research', label: 'Research' },
    { id: 'drones', label: 'Drones' },
    { id: 'weapons', label: 'Weapons' },
    { id: 'artifacts', label: 'Artifacts' },
    { id: 'crew', label: 'Crew' },
    { id: 'prestige', label: 'Prestige' },
  ];

  $: activeTab = $navigationStore.baseTab;

  function select(tab: BaseTabId): void {
    navigationStore.setBaseTab(tab);
  }
</script>

<div class="strip" role="tablist" aria-label="Base sections">
  {#each tabs as tab (tab.id)}
    <button
      role="tab"
      class="tab"
      class:active={activeTab === tab.id}
      aria-selected={activeTab === tab.id}
      on:click={() => select(tab.id)}
    >
      {tab.label}
    </button>
  {/each}
</div>

<style>
  .strip {
    display: flex;
    overflow-x: auto;
    gap: 4px;
    padding: 8px;
    border-bottom: 1px solid rgba(255, 255, 255, 0.1);
    flex-shrink: 0;
    -webkit-overflow-scrolling: touch;
  }

  .tab {
    flex-shrink: 0;
    min-height: 36px;
    padding: 8px 12px;
    border-radius: 6px;
    border: none;
    background: transparent;
    color: #99a;
    font-size: 13px;
    cursor: pointer;
  }

  .tab.active {
    background: rgba(102, 204, 255, 0.2);
    color: #66ccff;
    font-weight: 600;
  }
</style>
