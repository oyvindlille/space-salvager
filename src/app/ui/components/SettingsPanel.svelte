<script lang="ts">
  import { syncNow } from '$app/services/backendOrchestrator';
  import { restorePurchases } from '$app/services/restorePurchasesService';
  import { navigate } from '$app/services/router';
  import { isOnline, isSupabaseConfigured } from '$app/services/supabaseClient';
  import { cloudSyncStore } from '$app/stores/cloudSyncStore';
  import { restorePurchasesStore } from '$app/stores/restorePurchasesStore';
  import { settingsStore } from '$app/stores/settingsStore';
  import Button from '$app/ui/components/Button.svelte';

  let restoring = false;
  let syncing = false;

  $: backendEnabled = isSupabaseConfigured();
  $: syncStatus = $cloudSyncStore.status;
  $: lastSyncedLabel = $cloudSyncStore.lastSyncedAt
    ? new Date($cloudSyncStore.lastSyncedAt).toLocaleString()
    : 'Never';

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

  async function handleSyncNow(): Promise<void> {
    if (syncing || !backendEnabled || !isOnline()) return;
    syncing = true;
    try {
      await syncNow();
    } finally {
      syncing = false;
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
      {#if backendEnabled}
        <p class="account-line">
          {$cloudSyncStore.accountLabel ?? 'Signing in…'}
        </p>
        <p class="stub">
          Cloud save · {syncStatus}
          {#if $cloudSyncStore.lastSyncedAt}
            · Last synced {lastSyncedLabel}
          {/if}
        </p>
        <Button disabled={syncing || !isOnline()} on:click={handleSyncNow}>
          {syncing ? 'Syncing…' : isOnline() ? 'Sync Now' : 'Offline'}
        </Button>
      {:else}
        <p class="stub">Cloud save unavailable — add Supabase env vars to enable sync.</p>
      {/if}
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

  .account-line {
    font-size: 14px;
    margin: 0 0 6px;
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
