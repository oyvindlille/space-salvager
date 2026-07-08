<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  export let open = false;
  export let title = '';
  export let zIndex = 30;

  const dispatch = createEventDispatcher<{ close: void }>();

  function close(): void {
    dispatch('close');
  }
</script>

{#if open}
  <div class="backdrop" style:z-index={zIndex} role="presentation" on:click|self={close}>
    <div class="sheet" role="dialog" aria-modal="true" aria-label={title || 'Details'}>
      <div class="handle" aria-hidden="true"></div>
      {#if title}
        <header>
          <h2>{title}</h2>
          <button type="button" class="close" aria-label="Close" on:click={close}>×</button>
        </header>
      {/if}
      <div class="body">
        <slot />
      </div>
      {#if $$slots.actions}
        <div class="actions">
          <slot name="actions" />
        </div>
      {/if}
    </div>
  </div>
{/if}

<style>
  .backdrop {
    position: fixed;
    inset: 0;
    background: rgba(5, 5, 10, 0.55);
    display: flex;
    align-items: flex-end;
    justify-content: center;
  }

  .sheet {
    width: 100%;
    max-height: 70%;
    background: #12121c;
    border-radius: 16px 16px 0 0;
    border: 1px solid rgba(255, 255, 255, 0.1);
    border-bottom: none;
    padding: 8px 16px calc(16px + env(safe-area-inset-bottom));
    overflow-y: auto;
    animation: slide-up 0.22s ease-out;
  }

  @keyframes slide-up {
    from {
      transform: translateY(100%);
    }
    to {
      transform: translateY(0);
    }
  }

  .handle {
    width: 36px;
    height: 4px;
    border-radius: 2px;
    background: rgba(255, 255, 255, 0.2);
    margin: 4px auto 12px;
  }

  header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    margin-bottom: 12px;
  }

  h2 {
    margin: 0;
    font-size: 18px;
    font-weight: 600;
  }

  .close {
    background: none;
    border: none;
    color: #99a;
    font-size: 28px;
    line-height: 1;
    cursor: pointer;
    min-width: 44px;
    min-height: 44px;
    padding: 0;
  }

  .body {
    font-size: 14px;
    line-height: 1.5;
  }

  .actions {
    margin-top: 16px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
</style>
