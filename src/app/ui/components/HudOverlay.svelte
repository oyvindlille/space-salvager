<script lang="ts">
  import { formatDuration } from '$app/services/formatters';
  import { commandBridge } from '$app/services/gameBridge';
  import { gameSessionStore } from '$app/stores/gameSessionStore';
  import { runStore } from '$app/stores/runStore';
  import ProgressBar from './ProgressBar.svelte';

  $: hpPct = $runStore.maxHp > 0 ? Math.max(0, $runStore.hp / $runStore.maxHp) : 0;
  $: shieldPct = $runStore.maxShield > 0 ? Math.max(0, $runStore.shield / $runStore.maxShield) : 0;
  $: xpPct = $runStore.xpToNext > 0 ? Math.min(1, $runStore.xp / $runStore.xpToNext) : 0;
  $: elapsedLabel = formatDuration($runStore.elapsedMs);
  $: showShield = $runStore.maxShield > 0;

  function pause(): void {
    gameSessionStore.setPaused(true);
    commandBridge.emit('pause', undefined);
  }
</script>

<div class="hud">
  <div class="top-bar">
    <div class="stats">
      <span class="wave">Wave {$runStore.wave}</span>
      <span class="timer">{elapsedLabel}</span>
    </div>
    <button class="pause-btn" aria-label="Pause" on:click={pause}>⏸</button>
  </div>

  <div class="bars">
    <div class="bar-group">
      <span class="label">HP</span>
      <ProgressBar fill={hpPct} color="#ff5566" height={10} />
    </div>
    {#if showShield}
      <div class="bar-group">
        <span class="label">Shield</span>
        <ProgressBar fill={shieldPct} color="#66ccff" height={8} segments={5} />
      </div>
    {/if}
  </div>

  <div class="bottom">
    <div class="level">Lv {$runStore.level}</div>
    <div class="xp-wrap">
      <ProgressBar fill={xpPct} color="#66ffaa" height={6} />
    </div>
  </div>
</div>

<style>
  .hud {
    position: absolute;
    inset: 0;
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    pointer-events: none;
    color: #fff;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
    padding-top: env(safe-area-inset-top);
    padding-bottom: env(safe-area-inset-bottom);
  }

  .top-bar {
    display: flex;
    justify-content: space-between;
    align-items: flex-start;
    padding: 12px 16px 0;
    pointer-events: none;
  }

  .stats {
    display: flex;
    gap: 12px;
    font-size: 14px;
    font-weight: 600;
  }

  .pause-btn {
    pointer-events: auto;
    width: 44px;
    height: 44px;
    border-radius: 50%;
    border: none;
    background: rgba(0, 0, 0, 0.45);
    color: #fff;
    font-size: 18px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .bars {
    padding: 0 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
  }

  .bar-group {
    display: flex;
    align-items: center;
    gap: 8px;
  }

  .label {
    font-size: 11px;
    width: 42px;
    opacity: 0.8;
  }

  .bottom {
    padding: 0 16px 12px;
    display: flex;
    align-items: center;
    gap: 10px;
  }

  .level {
    font-size: 13px;
    font-weight: 600;
    min-width: 36px;
  }

  .xp-wrap {
    flex: 1;
  }
</style>
