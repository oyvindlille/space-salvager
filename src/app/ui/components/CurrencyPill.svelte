<script lang="ts">
  import { formatCurrency } from '$app/services/formatters';

  export let kind: 'credits' | 'research' | 'salvage' = 'credits';
  export let value: number;
  export let compact = false;
</script>

<span class="pill {kind}" class:compact>
  <span class="icon" aria-hidden="true">
    {#if kind === 'credits'}◎{:else if kind === 'research'}⚗{:else}◆{/if}
  </span>
  <span class="value">{formatCurrency(value)}</span>
</span>

<style>
  .pill {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 10px;
    border-radius: 999px;
    background: rgba(255, 255, 255, 0.08);
    font-size: 14px;
    font-weight: 600;
    color: #fff;
  }

  .pill.compact {
    padding: 4px 8px;
    font-size: 12px;
  }

  .credits .icon {
    color: #66ccff;
  }
  .research .icon {
    color: #bb88ff;
  }
  .salvage .icon {
    color: #ffaa55;
  }
</style>
