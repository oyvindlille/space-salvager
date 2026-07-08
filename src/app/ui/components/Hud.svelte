<script lang="ts">
  import { runStore } from '$app/stores/runStore';

  $: hpPct = $runStore.maxHp > 0 ? Math.max(0, $runStore.hp / $runStore.maxHp) : 0;
  $: xpPct = $runStore.xpToNext > 0 ? Math.min(1, $runStore.xp / $runStore.xpToNext) : 0;
  $: elapsedLabel = formatDuration($runStore.elapsedMs);

  function formatDuration(ms: number): string {
    const totalSeconds = Math.floor(ms / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return `${minutes}:${seconds.toString().padStart(2, '0')}`;
  }
</script>

<div class="hud">
  <div class="row">
    <span class="wave">Wave {$runStore.wave}</span>
    <span class="timer">{elapsedLabel}</span>
    <span class="level">Lv {$runStore.level}</span>
  </div>
  <div class="bar hp-bar">
    <div class="bar-fill hp-fill" style:width="{hpPct * 100}%"></div>
  </div>
  <div class="bar xp-bar">
    <div class="bar-fill xp-fill" style:width="{xpPct * 100}%"></div>
  </div>
</div>

<style>
  .hud {
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    padding: 12px 16px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    pointer-events: none;
    color: #fff;
    font-family: sans-serif;
    text-shadow: 0 1px 2px rgba(0, 0, 0, 0.8);
  }

  .row {
    display: flex;
    justify-content: space-between;
    font-size: 14px;
  }

  .bar {
    height: 8px;
    border-radius: 4px;
    background: rgba(255, 255, 255, 0.15);
    overflow: hidden;
  }

  .bar-fill {
    height: 100%;
    transition: width 0.15s ease-out;
  }

  .hp-fill {
    background: #ff5566;
  }

  .xp-fill {
    background: #66ffaa;
    height: 4px;
  }
</style>
