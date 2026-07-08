<script lang="ts">
  import { onMount } from 'svelte';
  import { playerStore } from '$app/stores/playerStore';
  import { metaStore } from '$app/stores/metaStore';
  import { getDrones, purchaseDrone } from '$app/services/metaProgressionService';
  import type { DroneConfig } from '$game/config/schemas';

  interface Row {
    drone: DroneConfig;
    owned: boolean;
    affordable: boolean;
  }

  let drones: DroneConfig[] = [];
  let pending: string | null = null;

  onMount(async () => {
    drones = await getDrones();
  });

  // See HangarPage's comment on why this is a single reactive `rows` computation rather than
  // template-level helper function calls.
  $: rows = drones.map((drone): Row => {
    const owned = $metaStore?.inventory.ownedDroneIds.includes(drone.id) ?? false;
    const credits = $playerStore?.credits ?? 0;
    return { drone, owned, affordable: credits >= drone.cost };
  });

  async function buy(row: Row): Promise<void> {
    pending = row.drone.id;
    await purchaseDrone(row.drone);
    pending = null;
  }
</script>

<div class="page">
  <h2>Drone Bay</h2>
  <p class="hint">
    Unlock support drones — owned drones start mounted on every future run as permanent companions.
  </p>
  <ul class="node-list">
    {#each rows as row (row.drone.id)}
      <li class="node">
        <div class="node-info">
          <strong>{row.drone.name}</strong>
          <span class="desc">{row.drone.description}</span>
        </div>
        {#if row.owned}
          <span class="maxed">OWNED</span>
        {:else}
          <button disabled={!row.affordable || pending === row.drone.id} on:click={() => buy(row)}>
            {row.drone.cost} cr
          </button>
        {/if}
      </li>
    {/each}
  </ul>
</div>

<style>
  .page {
    padding: 16px;
    color: #fff;
    font-family: sans-serif;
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
  .node-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 10px;
  }
  .node {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    background: rgba(255, 255, 255, 0.06);
    border-radius: 8px;
    padding: 10px 14px;
  }
  .node-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .desc {
    font-size: 12px;
    opacity: 0.7;
  }
  button {
    padding: 8px 14px;
    border-radius: 6px;
    border: none;
    background: #66ccff;
    color: #05050a;
    font-weight: 600;
    cursor: pointer;
    white-space: nowrap;
  }
  button:disabled {
    background: #445;
    color: #99a;
    cursor: not-allowed;
  }
  .maxed {
    opacity: 0.6;
    font-size: 12px;
    font-weight: 600;
  }
</style>
