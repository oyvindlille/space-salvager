<script lang="ts">
  import type { PrestigePreview } from '$app/services/prestigeService';
  import Button from '$app/ui/components/Button.svelte';
  import Dialog from '$app/ui/components/Dialog.svelte';
  import { createEventDispatcher } from 'svelte';

  export let preview: PrestigePreview;

  const dispatch = createEventDispatcher<{ confirm: void; cancel: void }>();
</script>

<Dialog zIndex={45}>
  <div class="panel">
    <h2>Confirm Prestige</h2>
    <p class="warn">
      This cannot be undone. You will earn +{preview.salvageTokensAwarded} Salvage Tokens.
    </p>

    <div class="columns">
      <div>
        <h3>Resets</h3>
        <ul>
          {#each preview.resets as item}
            <li>{item}</li>
          {/each}
        </ul>
      </div>
      <div>
        <h3>Keeps</h3>
        <ul>
          {#each preview.keeps as item}
            <li>{item}</li>
          {/each}
        </ul>
      </div>
    </div>

    <div class="actions">
      <Button variant="danger" fullWidth on:click={() => dispatch('confirm')}>Prestige</Button>
      <Button variant="secondary" fullWidth on:click={() => dispatch('cancel')}>Cancel</Button>
    </div>
  </div>
</Dialog>

<style>
  .panel {
    text-align: left;
  }

  h2 {
    margin: 0 0 8px;
    text-align: center;
  }

  .warn {
    text-align: center;
    font-size: 14px;
    color: #ff9d66;
    margin: 0 0 16px;
  }

  .columns {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 12px;
    margin-bottom: 20px;
  }

  h3 {
    margin: 0 0 8px;
    font-size: 13px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    opacity: 0.7;
  }

  ul {
    margin: 0;
    padding-left: 16px;
    font-size: 13px;
    line-height: 1.5;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
</style>
