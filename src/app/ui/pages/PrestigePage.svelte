<script lang="ts">
  import {
      getPrestigeConfig,
      getPrestigePreview,
      prestige,
      type PrestigePreview,
  } from '$app/services/prestigeService';
  import { playerStore } from '$app/stores/playerStore';
  import BaseSubPage from '$app/ui/components/BaseSubPage.svelte';
  import Button from '$app/ui/components/Button.svelte';
  import PrestigeConfirmDialog from '$app/ui/dialogs/PrestigeConfirmDialog.svelte';
  import type { PrestigeConfig } from '$game/config/schemas';
  import { calculateSalvageTokens, canPrestige } from '$game/economy/prestigeFormula';
  import { onMount } from 'svelte';

  let config: PrestigeConfig | null = null;
  let pending = false;
  let lastResultMessage: string | null = null;
  let confirmPreview: PrestigePreview | null = null;

  onMount(async () => {
    config = await getPrestigeConfig();
  });

  $: sectorReached = $playerStore?.sectorReached ?? 1;
  $: eligible = config ? canPrestige(config, sectorReached) : false;
  $: preview = config ? calculateSalvageTokens(config, sectorReached) : 0;

  async function openConfirm(): Promise<void> {
    confirmPreview = await getPrestigePreview();
  }

  function cancelConfirm(): void {
    confirmPreview = null;
  }

  async function doPrestige(): Promise<void> {
    pending = true;
    confirmPreview = null;
    const result = await prestige();
    pending = false;
    lastResultMessage = result
      ? `Prestiged! +${result.salvageTokensAwarded} Salvage Tokens.`
      : 'Prestige requirements not met.';
  }
</script>

<BaseSubPage
  title="Prestige"
  hint="Unlocked after clearing Sector {config?.minSectorToPrestige ??
    5}. Resets Weapons/Credits. Keeps Artifacts, Research, and Salvage Tokens."
>
  <p class="status">
    Sector reached: {sectorReached} &middot; Salvage Tokens: {$playerStore?.salvageTokens ?? 0}
  </p>
  {#if eligible}
    <p class="preview">Prestiging now would grant +{preview} Salvage Tokens.</p>
    <Button variant="danger" disabled={pending} on:click={openConfirm}>Prestige</Button>
  {:else}
    <p class="locked">Reach Sector {config?.minSectorToPrestige ?? 5} to unlock prestige.</p>
  {/if}
  {#if lastResultMessage}
    <p class="result">{lastResultMessage}</p>
  {/if}
</BaseSubPage>

{#if confirmPreview}
  <PrestigeConfirmDialog
    preview={confirmPreview}
    on:confirm={doPrestige}
    on:cancel={cancelConfirm}
  />
{/if}

<style>
  .status {
    font-size: 13px;
    margin: 0 0 8px;
  }

  .preview {
    font-size: 13px;
    color: #7dffb0;
    margin: 0 0 12px;
  }

  .locked {
    font-size: 13px;
    opacity: 0.7;
    margin: 0;
  }

  .result {
    font-size: 13px;
    margin-top: 12px;
    opacity: 0.85;
  }
</style>
