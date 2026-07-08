<script lang="ts">
  import { onMount } from 'svelte';
  import PhaserHost from '$app/ui/PhaserHost.svelte';
  import { initSaveOrchestrator } from '$app/services/saveOrchestrator';

  onMount(() => {
    void initSaveOrchestrator();
  });
</script>

<div class="portrait-viewport">
  <PhaserHost />
</div>
