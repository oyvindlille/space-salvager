<script lang="ts">
  export let padding = true;
</script>

<div class="card" class:padding>
  <slot />
</div>

<style>
  .card {
    background: rgba(255, 255, 255, 0.06);
    border-radius: 10px;
    border: 1px solid rgba(255, 255, 255, 0.1);
  }

  .padding {
    padding: 12px 14px;
  }
</style>
