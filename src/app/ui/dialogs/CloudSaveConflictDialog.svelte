<script lang="ts">
  import { resolveCloudSaveConflict as applyConflictChoice } from '$app/services/cloudSyncService';
  import { cloudSyncStore } from '$app/stores/cloudSyncStore';
  import Button from '$app/ui/components/Button.svelte';
  import Dialog from '$app/ui/components/Dialog.svelte';

  let resolving = false;

  $: conflict = $cloudSyncStore.pendingConflict;

  async function choose(choice: 'local' | 'cloud'): Promise<void> {
    if (resolving || !conflict) return;
    resolving = true;
    try {
      await applyConflictChoice(choice);
      cloudSyncStore.setPendingConflict(null);
      cloudSyncStore.setLastSyncedAt(Date.now());
    } finally {
      resolving = false;
    }
  }
</script>

{#if conflict}
  <Dialog zIndex={30}>
    <h2>Cloud Save Conflict</h2>
    <p>Your cloud save is newer and differs from this device. Which progress should we keep?</p>
    <div class="stats">
      <div>
        <h3>This device</h3>
        <p>
          {conflict.local.player.credits} Credits · Wave {conflict.local.statistics.highestWave}
        </p>
      </div>
      <div>
        <h3>Cloud</h3>
        <p>
          {conflict.cloud.player.credits} Credits · Wave {conflict.cloud.statistics.highestWave}
        </p>
      </div>
    </div>
    <div class="actions">
      <Button disabled={resolving} on:click={() => choose('local')}>Keep This Device</Button>
      <Button variant="primary" disabled={resolving} on:click={() => choose('cloud')}>
        Use Cloud Save
      </Button>
    </div>
  </Dialog>
{/if}

<style>
  h2 {
    margin: 0 0 8px;
    font-size: 18px;
  }

  p {
    margin: 0 0 16px;
    font-size: 14px;
    opacity: 0.85;
    line-height: 1.4;
  }

  .stats {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 16px;
  }

  h3 {
    margin: 0 0 4px;
    font-size: 13px;
    opacity: 0.7;
  }

  .stats p {
    margin: 0;
    font-size: 13px;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
</style>
