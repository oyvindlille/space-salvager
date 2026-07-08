<script lang="ts">
  import { navigate } from '$app/services/router';
  import { restorePurchases } from '$app/services/restorePurchasesService';
  import { restorePurchasesStore } from '$app/stores/restorePurchasesStore';
  import { settingsStore } from '$app/stores/settingsStore';
  import Button from '$app/ui/components/Button.svelte';

  let restoring = false;

  export let compact = false;
  export let onClose: (() => void) | undefined = undefined;

  function updateVolume(key: 'musicVolume' | 'effectsVolume' | 'uiVolume', value: number): void {
    void settingsStore.update({ [key]: value });
  }

  function updateSensitivity(value: number): void {
    void settingsStore.update({ controlSensitivity: value });
  }

  function toggle(key: 'colorblindMode' | 'reducedFlash' | 'reducedShake'): void {
    const current = $settingsStore;
    if (!current) return;
    void settingsStore.update({ [key]: !current[key] });
  }

  async function handleRestorePurchases(): Promise<void> {
    if (restoring) return;
    restoring = true;
    try {
      const result = await restorePurchases();
      restorePurchasesStore.show(result);
    } finally {
      restoring = false;
    }
  }
</script>

{#if $settingsStore}
  <section>
    <h2>Audio</h2>
    <label>
      Music
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={$settingsStore.musicVolume}
        on:input={(e) => updateVolume('musicVolume', +e.currentTarget.value)}
      />
    </label>
    <label>
      Effects
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={$settingsStore.effectsVolume}
        on:input={(e) => updateVolume('effectsVolume', +e.currentTarget.value)}
      />
    </label>
    <label>
      UI
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={$settingsStore.uiVolume}
        on:input={(e) => updateVolume('uiVolume', +e.currentTarget.value)}
      />
    </label>
  </section>

  <section>
    <h2>Accessibility</h2>
    <label class="toggle">
      <input
        type="checkbox"
        checked={$settingsStore.colorblindMode}
        on:change={() => toggle('colorblindMode')}
      />
      Colorblind palette
    </label>
    <label class="toggle">
      <input
        type="checkbox"
        checked={$settingsStore.reducedFlash}
        on:change={() => toggle('reducedFlash')}
      />
      Reduced screen flash
    </label>
    <label class="toggle">
      <input
        type="checkbox"
        checked={$settingsStore.reducedShake}
        on:change={() => toggle('reducedShake')}
      />
      Reduced screen shake
    </label>
    <label>
      Control sensitivity
      <input
        type="range"
        min="0"
        max="1"
        step="0.05"
        value={$settingsStore.controlSensitivity}
        on:input={(e) => updateSensitivity(+e.currentTarget.value)}
      />
    </label>
  </section>

  {#if !compact}
    <section>
      <h2>Account</h2>
      <p class="stub">Anonymous account — cloud save linking lands in Phase 7.</p>
      <Button disabled title="Phase 7">Sync Now — Coming Soon</Button>
    </section>

    <section>
      <h2>More</h2>
      <div class="links">
        <button class="link" on:click={() => navigate('/achievements')}>Achievements</button>
        <button class="link" on:click={() => navigate('/statistics')}>Statistics</button>
      </div>
      <Button disabled={restoring} on:click={handleRestorePurchases}>
        {restoring ? 'Restoring…' : 'Restore Purchases'}
      </Button>
      <div class="legal">
        <a href="https://example.com/privacy" target="_blank" rel="noopener">Privacy Policy</a>
        <a href="https://example.com/terms" target="_blank" rel="noopener">Terms of Service</a>
      </div>
    </section>
  {:else if onClose}
    <Button variant="primary" fullWidth on:click={onClose}>Back to Pause</Button>
  {/if}
{/if}

<style>
  section {
    margin-bottom: 24px;
  }

  h2 {
    margin: 0 0 12px;
    font-size: 15px;
    opacity: 0.85;
  }

  label {
    display: flex;
    flex-direction: column;
    gap: 6px;
    margin-bottom: 12px;
    font-size: 13px;
  }

  label.toggle {
    flex-direction: row;
    align-items: center;
    gap: 10px;
    min-height: 44px;
  }

  input[type='range'] {
    width: 100%;
  }

  .stub {
    font-size: 13px;
    opacity: 0.7;
    margin: 0 0 10px;
  }

  .links {
    display: flex;
    gap: 16px;
    margin-bottom: 12px;
  }

  .link {
    background: none;
    border: none;
    color: #66ccff;
    font-size: 14px;
    cursor: pointer;
    padding: 8px 0;
    min-height: 44px;
  }

  .legal {
    display: flex;
    gap: 16px;
    margin-top: 16px;
    font-size: 12px;
  }

  .legal a {
    color: #889;
  }
</style>
