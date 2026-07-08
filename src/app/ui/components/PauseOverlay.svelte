<script lang="ts">
  import { commandBridge } from '$app/services/gameBridge';
  import { gameSessionStore } from '$app/stores/gameSessionStore';
  import Button from './Button.svelte';
  import Dialog from './Dialog.svelte';
  import SettingsPanel from './SettingsPanel.svelte';

  let confirmQuit = false;
  let showSettings = false;

  function resume(): void {
    confirmQuit = false;
    showSettings = false;
    gameSessionStore.setPaused(false);
    commandBridge.emit('resume', undefined);
  }

  function requestQuit(): void {
    confirmQuit = true;
  }

  function cancelQuit(): void {
    confirmQuit = false;
  }

  function quitToMenu(): void {
    confirmQuit = false;
    showSettings = false;
    gameSessionStore.setPaused(false);
    commandBridge.emit('quit-to-menu', undefined);
  }

  function openSettings(): void {
    showSettings = true;
  }

  function closeSettings(): void {
    showSettings = false;
  }
</script>

{#if showSettings}
  <Dialog zIndex={35}>
    <div class="settings-panel">
      <h2>Settings</h2>
      <SettingsPanel compact onClose={closeSettings} />
    </div>
  </Dialog>
{:else}
  <Dialog zIndex={30}>
    <div class="panel">
      <h2>Paused</h2>
      {#if confirmQuit}
        <p class="warn">Quit now? Your run will end without saving progress.</p>
        <div class="actions">
          <Button variant="danger" fullWidth on:click={quitToMenu}>Quit to Menu</Button>
          <Button variant="secondary" fullWidth on:click={cancelQuit}>Cancel</Button>
        </div>
      {:else}
        <div class="actions">
          <Button variant="primary" fullWidth on:click={resume}>Resume</Button>
          <Button variant="secondary" fullWidth on:click={openSettings}>Settings</Button>
          <Button variant="secondary" fullWidth on:click={requestQuit}>Quit to Menu</Button>
        </div>
      {/if}
    </div>
  </Dialog>
{/if}

<style>
  .panel,
  .settings-panel {
    text-align: center;
  }

  .settings-panel {
    text-align: left;
    max-height: 70vh;
    overflow-y: auto;
  }

  .settings-panel h2 {
    text-align: center;
  }

  h2 {
    margin: 0 0 20px;
  }

  .warn {
    font-size: 14px;
    opacity: 0.85;
    margin: 0 0 16px;
    line-height: 1.4;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
</style>
