<script lang="ts">
  import { onMount, onDestroy } from 'svelte';
  import type Phaser from 'phaser';
  import { createGame } from '$game/createGame';

  let container: HTMLDivElement;
  let game: Phaser.Game | undefined;

  onMount(() => {
    game = createGame(container);
  });

  onDestroy(() => {
    game?.destroy(true);
  });
</script>

<div class="phaser-host" bind:this={container}></div>

<style>
  .phaser-host {
    width: 100%;
    height: 100%;
  }

  .phaser-host :global(canvas) {
    display: block;
  }
</style>
