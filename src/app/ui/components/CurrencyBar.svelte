<script lang="ts">
  import { playerStore } from '$app/stores/playerStore';
  import CurrencyPill from './CurrencyPill.svelte';
</script>

<div class="bar">
  <CurrencyPill kind="credits" value={$playerStore?.credits ?? 0} />
  <CurrencyPill kind="research" value={$playerStore?.research ?? 0} />
  <CurrencyPill kind="salvage" value={$playerStore?.salvageTokens ?? 0} />
</div>

<style>
  .bar {
    display: flex;
    gap: 8px;
    flex-wrap: wrap;
    padding: 12px 16px;
    padding-top: calc(12px + env(safe-area-inset-top));
    border-bottom: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(5, 5, 10, 0.95);
    flex-shrink: 0;
  }
</style>
