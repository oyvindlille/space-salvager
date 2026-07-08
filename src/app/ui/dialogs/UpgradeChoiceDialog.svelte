<script lang="ts">
  import type { UpgradeChoice } from '$app/services/gameBridge';
  import { rerollUpgradeChoices } from '$app/services/rewardedPlacementService';
  import { getAdsService } from '$app/services/adsService';
  import { settingsStore } from '$app/stores/settingsStore';
  import Button from '$app/ui/components/Button.svelte';
  import Card from '$app/ui/components/Card.svelte';
  import Dialog from '$app/ui/components/Dialog.svelte';

  export let choices: UpgradeChoice[];
  export let onChoose: (upgradeId: string) => void;

  let rerolling = false;
  let rerolled = false;

  $: adsRemoved = $settingsStore?.adsRemoved ?? false;
  $: canReroll =
    !rerolled &&
    getAdsService().canOfferRewarded('reroll_upgrades', {
      adsRemoved,
      inGameplay: false,
      runStartingSoon: false,
      levelUpChoiceOpen: true,
    });

  async function reroll(): Promise<void> {
    if (rerolling || rerolled || !canReroll) return;
    rerolling = true;
    try {
      const ok = await rerollUpgradeChoices();
      if (ok) rerolled = true;
    } finally {
      rerolling = false;
    }
  }
</script>

<Dialog zIndex={40}>
  <div class="dialog">
    <h2>Level Up!</h2>
    <p class="subtitle">Choose an upgrade</p>
    <div class="choices">
      {#each choices as choice (choice.id)}
        <button class="choice-btn" on:click={() => onChoose(choice.id)}>
          <Card padding={true}>
            <span class="name">{choice.name}</span>
            <span class="rarity rarity-{choice.rarity}">{choice.rarity}</span>
            <span class="description">{choice.description}</span>
          </Card>
        </button>
      {/each}
    </div>
    <Button disabled={rerolling || rerolled || !canReroll} variant="secondary" fullWidth on:click={reroll}>
      {#if rerolled}
        Choices Rerolled
      {:else if rerolling}
        Watching…
      {:else if adsRemoved}
        Reroll (Remove Ads)
      {:else}
        Watch Ad — Reroll Choices
      {/if}
    </Button>
  </div>
</Dialog>

<style>
  .dialog {
    text-align: center;
  }

  h2 {
    margin: 0 0 4px;
  }

  .subtitle {
    margin: 0 0 16px;
    opacity: 0.7;
  }

  .choices {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin-bottom: 12px;
  }

  .choice-btn {
    width: 100%;
    padding: 0;
    border: none;
    background: none;
    cursor: pointer;
    text-align: left;
    color: inherit;
  }

  .choice-btn :global(.card) {
    border-color: rgba(255, 255, 255, 0.2);
    transition: background 0.15s;
  }

  .choice-btn:hover :global(.card) {
    background: rgba(255, 255, 255, 0.12);
  }

  .name {
    display: block;
    font-weight: 600;
  }

  .rarity {
    display: block;
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    opacity: 0.7;
    margin-top: 4px;
  }

  .description {
    display: block;
    font-size: 13px;
    opacity: 0.85;
    margin-top: 4px;
  }

  .rarity-rare :global(.card) {
    border-color: #5599ff;
  }

  .rarity-epic :global(.card) {
    border-color: #bb66ff;
  }

  .rarity-legendary :global(.card) {
    border-color: #ffaa33;
  }
</style>
