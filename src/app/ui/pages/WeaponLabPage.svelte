<script lang="ts">
  import {
      equipWeapon,
      getWeaponUnlocks,
      purchaseWeapon,
  } from '$app/services/metaProgressionService';
  import { metaStore } from '$app/stores/metaStore';
  import { playerStore } from '$app/stores/playerStore';
  import { purchaseConfirmStore } from '$app/stores/purchaseConfirmStore';
  import BaseSubPage from '$app/ui/components/BaseSubPage.svelte';
  import UpgradeRow from '$app/ui/components/UpgradeRow.svelte';
  import type { WeaponUnlockConfig } from '$game/config/schemas';
  import { onMount } from 'svelte';

  interface Row {
    unlock: WeaponUnlockConfig;
    owned: boolean;
    equipped: boolean;
    affordable: boolean;
    label: string;
  }

  let unlocks: WeaponUnlockConfig[] = [];
  let pending: string | null = null;

  onMount(async () => {
    unlocks = await getWeaponUnlocks();
  });

  $: rows = unlocks.map((unlock): Row => {
    const ownedIds = $metaStore?.inventory.ownedWeaponIds ?? [];
    const equippedIds = $metaStore?.inventory.equippedWeaponIds ?? [];
    const credits = $playerStore?.credits ?? 0;
    const owned = unlock.defaultOwned || ownedIds.includes(unlock.id);
    const equipped = equippedIds.length > 0 ? equippedIds.includes(unlock.id) : unlock.defaultOwned;
    return {
      unlock,
      owned,
      equipped,
      affordable: credits >= unlock.cost,
      label: unlock.id.replace(/_/g, ' '),
    };
  });

  function buy(row: Row): void {
    const doBuy = async () => {
      pending = row.unlock.id;
      await purchaseWeapon(row.unlock);
      pending = null;
    };
    purchaseConfirmStore.maybeConfirm(
      row.unlock.cost,
      {
        title: 'Unlock Weapon',
        message: `Permanently unlock ${row.label}?`,
        costLabel: `${row.unlock.cost} Credits`,
      },
      doBuy,
    );
  }

  async function equip(row: Row): Promise<void> {
    await equipWeapon(row.unlock.id);
  }
</script>

<BaseSubPage
  title="Weapon Lab"
  hint="Unlock new weapons with Credits, then equip one as your run's starting weapon."
>
  {#each rows as row (row.unlock.id)}
    <UpgradeRow
      title={row.label}
      statusLabel={row.equipped ? 'EQUIPPED' : undefined}
      actionLabel={!row.owned ? `${row.unlock.cost} cr` : !row.equipped ? 'Equip' : undefined}
      actionDisabled={!row.owned && (!row.affordable || pending === row.unlock.id)}
      actionTitle={!row.owned && !row.affordable ? 'Not enough Credits' : undefined}
      on:action={() => (row.owned ? equip(row) : buy(row))}
    />
  {/each}
</BaseSubPage>
