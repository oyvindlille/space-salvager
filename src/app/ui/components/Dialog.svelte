<script lang="ts">
  import { createEventDispatcher } from 'svelte';

  export let dismissible = false;
  export let zIndex = 20;

  const dispatch = createEventDispatcher<{ close: void }>();

  function dispatchClose(): void {
    dispatch('close');
  }
</script>

<!-- Backdrop click intentionally does not dismiss blocking dialogs -->
<div
  class="backdrop"
  style:z-index={zIndex}
  role="presentation"
  on:click|self={() => dismissible && dispatchClose()}
>
  <div class="card" role="dialog" aria-modal="true">
    <slot />
  </div>
</div>

<style>
  .backdrop {
    position: absolute;
    inset: 0;
    background: rgba(5, 5, 10, 0.8);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 16px;
    padding-bottom: calc(16px + env(safe-area-inset-bottom));
    padding-top: calc(16px + env(safe-area-inset-top));
  }

  .card {
    width: min(100%, 420px);
    max-height: 90%;
    overflow-y: auto;
    color: #fff;
  }
</style>
