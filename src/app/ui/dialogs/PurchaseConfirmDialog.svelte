<script lang="ts">
  import { purchaseConfirmStore } from '$app/stores/purchaseConfirmStore';
  import Button from '$app/ui/components/Button.svelte';
  import Dialog from '$app/ui/components/Dialog.svelte';

  $: request = $purchaseConfirmStore;

  async function confirm(): Promise<void> {
    if (!request) return;
    const action = request.onConfirm;
    purchaseConfirmStore.clear();
    await action();
  }

  function cancel(): void {
    purchaseConfirmStore.clear();
  }
</script>

{#if request}
  <Dialog zIndex={45}>
    <div class="panel">
      <h2>{request.title}</h2>
      <p>{request.message}</p>
      <p class="cost">{request.costLabel}</p>
      <div class="actions">
        <Button variant="primary" fullWidth on:click={confirm}>Confirm</Button>
        <Button variant="secondary" fullWidth on:click={cancel}>Cancel</Button>
      </div>
    </div>
  </Dialog>
{/if}

<style>
  .panel {
    text-align: center;
  }

  h2 {
    margin: 0 0 12px;
  }

  p {
    margin: 0 0 8px;
    font-size: 14px;
    opacity: 0.85;
    line-height: 1.4;
  }

  .cost {
    font-weight: 600;
    color: #66ccff;
    margin-bottom: 20px;
  }

  .actions {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
</style>
