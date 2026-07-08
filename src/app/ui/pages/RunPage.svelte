<script lang="ts">
  import { gameSessionStore } from '$app/stores/gameSessionStore';
  import BossIntroBanner from '$app/ui/components/BossIntroBanner.svelte';
  import HudOverlay from '$app/ui/components/HudOverlay.svelte';
  import PauseOverlay from '$app/ui/components/PauseOverlay.svelte';
</script>

{#if $gameSessionStore.screen === 'run'}
  <HudOverlay />
  {#if $gameSessionStore.paused}
    <PauseOverlay />
  {/if}
  {#if $gameSessionStore.bossIntro}
    <BossIntroBanner bossName={$gameSessionStore.bossIntro.name} />
  {/if}
{/if}
