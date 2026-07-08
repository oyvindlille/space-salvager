<script lang="ts">
  import PageShell from '$app/ui/components/PageShell.svelte';
  import SettingsPanel from '$app/ui/components/SettingsPanel.svelte';
</script>

<div class="page">
  <PageShell title="Settings">
    <SettingsPanel />
  </PageShell>
</div>

<style>
  .page {
    height: 100%;
  }
</style>
