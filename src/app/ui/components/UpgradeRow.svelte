<script lang="ts">
  import { createEventDispatcher } from 'svelte';
  import Button from './Button.svelte';

  export let title: string;
  export let description: string | undefined = undefined;
  export let meta: string | undefined = undefined;
  export let actionLabel: string | undefined = undefined;
  export let actionDisabled = false;
  export let actionTitle: string | undefined = undefined;
  export let statusLabel: string | undefined = undefined;

  const dispatch = createEventDispatcher<{ action: void }>();
</script>

<div class="row">
  <div class="info">
    <strong>{title}</strong>
    {#if description}
      <span class="desc">{description}</span>
    {/if}
    {#if meta}
      <span class="meta">{meta}</span>
    {/if}
  </div>
  <div class="action">
    {#if statusLabel}
      <span class="status">{statusLabel}</span>
    {:else if actionLabel}
      <Button
        variant="primary"
        disabled={actionDisabled}
        title={actionTitle}
        on:click={() => dispatch('action')}
      >
        {actionLabel}
      </Button>
    {/if}
  </div>
</div>

<style>
  .row {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: rgba(255, 255, 255, 0.06);
    border-radius: 8px;
    padding: 10px 14px;
  }

  .info {
    display: flex;
    flex-direction: column;
    gap: 2px;
    min-width: 0;
  }

  .desc,
  .meta {
    font-size: 12px;
    opacity: 0.7;
  }

  .action {
    flex-shrink: 0;
  }

  .status {
    font-size: 12px;
    font-weight: 600;
    opacity: 0.65;
    text-transform: uppercase;
  }

  :global(.row .btn) {
    padding: 8px 14px;
    min-height: 36px;
    font-size: 13px;
  }
</style>
