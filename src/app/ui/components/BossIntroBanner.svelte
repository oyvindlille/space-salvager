<script lang="ts">
  import { onMount } from 'svelte';

  export let bossName: string;

  let visible = true;

  onMount(() => {
    const timer = setTimeout(() => {
      visible = false;
    }, 2000);
    return () => clearTimeout(timer);
  });
</script>

{#if visible}
  <div class="banner" role="status" aria-live="polite">
    <span class="label">Boss Incoming</span>
    <strong>{bossName}</strong>
  </div>
{/if}

<style>
  .banner {
    position: absolute;
    top: calc(72px + env(safe-area-inset-top));
    left: 16px;
    right: 16px;
    padding: 12px 16px;
    border-radius: 8px;
    background: rgba(180, 40, 60, 0.85);
    text-align: center;
    pointer-events: none;
    animation: slide-in 0.3s ease-out;
    z-index: 15;
  }

  .label {
    display: block;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.08em;
    opacity: 0.85;
    margin-bottom: 4px;
  }

  strong {
    font-size: 18px;
  }

  @keyframes slide-in {
    from {
      transform: translateY(-20px);
      opacity: 0;
    }
    to {
      transform: translateY(0);
      opacity: 1;
    }
  }
</style>
