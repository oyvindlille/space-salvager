<script lang="ts">
  export let title: string;
  export let hint: string | undefined = undefined;
</script>

<div class="sub-page">
  <h2>{title}</h2>
  {#if hint}
    <p class="hint">{hint}</p>
  {/if}
  <div class="list">
    <slot />
  </div>
</div>

<style>
  .sub-page {
    padding: 16px;
    color: #fff;
    overflow-y: auto;
    height: 100%;
    box-sizing: border-box;
  }

  h2 {
    margin: 0 0 4px;
  }

  .hint {
    opacity: 0.7;
    font-size: 13px;
    margin: 0 0 16px;
  }

  .list {
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
</style>
