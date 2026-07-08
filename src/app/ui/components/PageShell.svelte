<script lang="ts">
  export let title: string | undefined = undefined;
  export let scroll = true;
</script>

<div class="shell">
  {#if title}
    <header class="header">
      <h1>{title}</h1>
    </header>
  {/if}
  <div class="content" class:scroll>
    <slot />
  </div>
</div>

<style>
  .shell {
    display: flex;
    flex-direction: column;
    height: 100%;
    color: #fff;
    background: #05050a;
  }

  .header {
    padding: 12px 16px 0;
    flex-shrink: 0;
  }

  h1 {
    margin: 0;
    font-size: 22px;
  }

  .content {
    flex: 1;
    min-height: 0;
    padding: 16px;
    padding-bottom: calc(16px + env(safe-area-inset-bottom));
  }

  .content.scroll {
    overflow-y: auto;
    -webkit-overflow-scrolling: touch;
  }
</style>
