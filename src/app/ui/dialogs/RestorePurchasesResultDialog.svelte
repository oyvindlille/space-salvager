<script lang="ts">
  import { restorePurchasesStore } from '$app/stores/restorePurchasesStore';
  import Button from '$app/ui/components/Button.svelte';
  import Dialog from '$app/ui/components/Dialog.svelte';

  $: result = $restorePurchasesStore;

  $: title =
    result?.status === 'success'
      ? 'Purchases Restored'
      : result?.status === 'error'
        ? 'Restore Failed'
        : 'Nothing to Restore';

  $: message =
    result?.status === 'success'
      ? `Restored ${result.restoredCount} purchase${result.restoredCount === 1 ? '' : 's'}.`
      : result?.status === 'error'
        ? result.message
        : 'No previous purchases were found for this account.';

  function dismiss(): void {
    restorePurchasesStore.clear();
  }
</script>

{#if result}
  <Dialog zIndex={45}>
    <div class="panel">
      <h2>{title}</h2>
      <p>{message}</p>
      <Button variant="primary" fullWidth on:click={dismiss}>OK</Button>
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
    margin: 0 0 20px;
    font-size: 14px;
    opacity: 0.85;
    line-height: 1.4;
  }
</style>
