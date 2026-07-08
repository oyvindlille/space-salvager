<script lang="ts">
  export let fill = 0;
  export let color = '#66ccff';
  export let height = 8;
  export let segments = 0;

  function segmentIndices(count: number): number[] {
    return Array.from({ length: count }, (_, index) => index);
  }
</script>

<div class="track" style:height="{height}px">
  {#if segments > 0}
    <div class="segments">
      {#each segmentIndices(segments) as i (i)}
        <div class="segment" class:filled={fill >= (i + 1) / segments} style:--color={color}></div>
      {/each}
    </div>
  {:else}
    <div
      class="fill"
      style:width="{Math.min(100, Math.max(0, fill * 100))}%"
      style:--color={color}
    ></div>
  {/if}
</div>

<style>
  .track {
    width: 100%;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.15);
    overflow: hidden;
    position: relative;
  }

  .fill {
    height: 100%;
    background: var(--color);
    transition: width 0.15s ease-out;
  }

  .segments {
    display: flex;
    gap: 2px;
    height: 100%;
  }

  .segment {
    flex: 1;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 2px;
  }

  .segment.filled {
    background: var(--color);
  }
</style>
