<script lang="ts">
  import type { UpgradeChoice } from '$app/services/gameBridge';

  export let choices: UpgradeChoice[];
  export let onChoose: (upgradeId: string) => void;
</script>

<div class="overlay">
  <div class="dialog">
    <h2>Level Up!</h2>
    <p class="subtitle">Choose an upgrade</p>
    <div class="choices">
      {#each choices as choice (choice.id)}
        <button class="choice rarity-{choice.rarity}" on:click={() => onChoose(choice.id)}>
          <span class="name">{choice.name}</span>
          <span class="rarity">{choice.rarity}</span>
          <span class="description">{choice.description}</span>
        </button>
      {/each}
    </div>
  </div>
</div>

<style>
  .overlay {
    position: absolute;
    inset: 0;
    background: rgba(5, 5, 10, 0.75);
    display: flex;
    align-items: center;
    justify-content: center;
    font-family: sans-serif;
    color: #fff;
  }

  .dialog {
    width: min(90%, 420px);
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
  }

  .choice {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 12px 16px;
    border-radius: 8px;
    border: 1px solid rgba(255, 255, 255, 0.2);
    background: rgba(255, 255, 255, 0.05);
    color: inherit;
    text-align: left;
    cursor: pointer;
  }

  .choice:hover {
    background: rgba(255, 255, 255, 0.12);
  }

  .name {
    font-weight: 600;
  }

  .rarity {
    font-size: 11px;
    text-transform: uppercase;
    letter-spacing: 0.05em;
    opacity: 0.7;
  }

  .description {
    font-size: 13px;
    opacity: 0.85;
  }

  .rarity-rare {
    border-color: #5599ff;
  }

  .rarity-epic {
    border-color: #bb66ff;
  }

  .rarity-legendary {
    border-color: #ffaa33;
  }
</style>
