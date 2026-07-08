<script lang="ts">
  import { onMount } from 'svelte';
  import { playerStore } from '$app/stores/playerStore';
  import { getPrestigeConfig, prestige } from '$app/services/prestigeService';
  import { canPrestige, calculateSalvageTokens } from '$game/economy/prestigeFormula';
  import type { PrestigeConfig } from '$game/config/schemas';

  let config: PrestigeConfig | null = null;
  let pending = false;
  let lastResultMessage: string | null = null;

  onMount(async () => {
    config = await getPrestigeConfig();
  });

  // Inlined against the pure `canPrestige`/`calculateSalvageTokens` (rather than the service's
  // snapshot-based `canPlayerPrestige`, which reads `get(playerStore)` once and wouldn't react to
  // later changes) so this recomputes whenever `$playerStore.sectorReached` changes — see
  // HangarPage's comment for why plain-function template helpers over store state don't react.
  $: sectorReached = $playerStore?.sectorReached ?? 1;
  $: eligible = config ? canPrestige(config, sectorReached) : false;
  $: preview = config ? calculateSalvageTokens(config, sectorReached) : 0;

  async function doPrestige(): Promise<void> {
    pending = true;
    const result = await prestige();
    pending = false;
    lastResultMessage = result
      ? `Prestiged! +${result.salvageTokensAwarded} Salvage Tokens.`
      : 'Prestige requirements not met.';
  }
</script>

<div class="page">
  <h2>Prestige</h2>
  <p class="hint">
    Unlocked after clearing Sector {config?.minSectorToPrestige ?? 5}. Resets Weapons/Credits/run
    upgrades. Keeps Artifacts, Research, and Salvage Tokens.
  </p>
  <p class="status">
    Sector reached: {sectorReached} &middot; Salvage Tokens: {$playerStore?.salvageTokens ?? 0}
  </p>
  {#if eligible}
    <p class="preview">Prestiging now would grant +{preview} Salvage Tokens.</p>
  {/if}
  <button disabled={!eligible || pending} on:click={doPrestige}>Prestige</button>
  {#if lastResultMessage}
    <p class="result">{lastResultMessage}</p>
  {/if}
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
    margin: 0 0 12px;
  }
  .status {
    font-size: 13px;
    margin: 0 0 8px;
  }
  .preview {
    font-size: 13px;
    color: #7dffb0;
    margin: 0 0 12px;
  }
  .result {
    font-size: 13px;
    margin-top: 12px;
    opacity: 0.85;
  }
  button {
    padding: 10px 18px;
    border-radius: 8px;
    border: none;
    background: #ff9d66;
    color: #05050a;
    font-weight: 600;
    cursor: pointer;
  }
  button:disabled {
    background: #445;
    color: #99a;
    cursor: not-allowed;
  }
</style>
