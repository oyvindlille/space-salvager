<script lang="ts">
  import { getDrones, purchaseDrone } from '$app/services/metaProgressionService';
  import { metaStore } from '$app/stores/metaStore';
  import { playerStore } from '$app/stores/playerStore';
  import { purchaseConfirmStore } from '$app/stores/purchaseConfirmStore';
  import BaseSubPage from '$app/ui/components/BaseSubPage.svelte';
  import UpgradeRow from '$app/ui/components/UpgradeRow.svelte';
  import type { DroneConfig } from '$game/config/schemas';
  import { onMount } from 'svelte';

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

  $: rows = drones.map((drone): Row => {
    const owned = $metaStore?.inventory.ownedDroneIds.includes(drone.id) ?? false;
    const credits = $playerStore?.credits ?? 0;
    return { drone, owned, affordable: credits >= drone.cost };
  });

  function buy(row: Row): void {
    const doBuy = async () => {
      pending = row.drone.id;
      await purchaseDrone(row.drone);
      pending = null;
    };
    purchaseConfirmStore.maybeConfirm(
      row.drone.cost,
      {
        title: 'Unlock Drone',
        message: `Purchase ${row.drone.name}?`,
        costLabel: `${row.drone.cost} Credits`,
      },
      doBuy,
    );
  }
</script>

<BaseSubPage
  title="Drone Bay"
  hint="Unlock support drones — owned drones start mounted on every future run as permanent companions."
>
  {#each rows as row (row.drone.id)}
    <UpgradeRow
      title={row.drone.name}
      description={row.drone.description}
      statusLabel={row.owned ? 'OWNED' : undefined}
      actionLabel={!row.owned ? `${row.drone.cost} cr` : undefined}
      actionDisabled={!row.owned && (!row.affordable || pending === row.drone.id)}
      actionTitle={!row.owned && !row.affordable ? 'Not enough Credits' : undefined}
      on:action={() => buy(row)}
    />
  {/each}
</BaseSubPage>
