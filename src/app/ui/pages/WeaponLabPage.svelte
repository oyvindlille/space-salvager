<script lang="ts">
  import { onMount } from 'svelte';
  import { playerStore } from '$app/stores/playerStore';
  import { metaStore } from '$app/stores/metaStore';
  import {
    getWeaponUnlocks,
    purchaseWeapon,
    equipWeapon,
  } from '$app/services/metaProgressionService';
  import type { WeaponUnlockConfig } from '$game/config/schemas';

  interface Row {
    unlock: WeaponUnlockConfig;
    owned: boolean;
    equipped: boolean;
    affordable: boolean;
  }

  let unlocks: WeaponUnlockConfig[] = [];
  let pending: string | null = null;

  onMount(async () => {
    unlocks = await getWeaponUnlocks();
  });

  // See HangarPage's comment on why this is a single reactive `rows` computation rather than
  // template-level helper function calls.
  $: rows = unlocks.map((unlock): Row => {
    const ownedIds = $metaStore?.inventory.ownedWeaponIds ?? [];
    const equippedIds = $metaStore?.inventory.equippedWeaponIds ?? [];
    const credits = $playerStore?.credits ?? 0;
    const owned = unlock.defaultOwned || ownedIds.includes(unlock.id);
    const equipped = equippedIds.length > 0 ? equippedIds.includes(unlock.id) : unlock.defaultOwned;
    return { unlock, owned, equipped, affordable: credits >= unlock.cost };
  });

  async function buy(row: Row): Promise<void> {
    pending = row.unlock.id;
    await purchaseWeapon(row.unlock);
    pending = null;
  }

  async function equip(row: Row): Promise<void> {
    await equipWeapon(row.unlock.id);
  }
</script>

<div class="page">
  <h2>Weapon Lab</h2>
  <p class="hint">Unlock new weapons with Credits, then equip one as your run's starting weapon.</p>
  <ul class="node-list">
    {#each rows as row (row.unlock.id)}
      <li class="node">
        <div class="node-info">
          <strong>{row.unlock.id}</strong>
          {#if row.equipped}
            <span class="desc equipped">Equipped</span>
          {/if}
        </div>
        {#if !row.owned}
          <button disabled={!row.affordable || pending === row.unlock.id} on:click={() => buy(row)}>
            {row.unlock.cost} cr
          </button>
        {:else if !row.equipped}
          <button on:click={() => equip(row)}>Equip</button>
        {:else}
          <span class="maxed">EQUIPPED</span>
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
    text-transform: capitalize;
  }
  .node-info {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .desc.equipped {
    font-size: 12px;
    color: #7dffb0;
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
