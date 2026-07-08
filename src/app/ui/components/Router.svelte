<script lang="ts">
  import type { RoutePath } from '$app/stores/navigationStore';
  import { navigationStore } from '$app/stores/navigationStore';
  import AchievementsPage from '$app/ui/pages/AchievementsPage.svelte';
  import BasePage from '$app/ui/pages/BasePage.svelte';
  import InventoryPage from '$app/ui/pages/InventoryPage.svelte';
  import LoadoutPage from '$app/ui/pages/LoadoutPage.svelte';
  import MainMenuPage from '$app/ui/pages/MainMenuPage.svelte';
  import SettingsPage from '$app/ui/pages/SettingsPage.svelte';
  import ShopPage from '$app/ui/pages/ShopPage.svelte';
  import StatisticsPage from '$app/ui/pages/StatisticsPage.svelte';

  $: path = $navigationStore.path;

  const pages: Record<RoutePath, typeof MainMenuPage> = {
    '/': MainMenuPage,
    '/loadout': LoadoutPage,
    '/base': BasePage,
    '/shop': ShopPage,
    '/inventory': InventoryPage,
    '/settings': SettingsPage,
    '/achievements': AchievementsPage,
    '/statistics': StatisticsPage,
  };
</script>

{#key path}
  <svelte:component this={pages[path]} />
{/key}
