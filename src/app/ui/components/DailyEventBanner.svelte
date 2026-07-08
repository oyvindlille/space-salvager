<script lang="ts">
  import { dailyEventStore } from '$app/services/backendDataService';
</script>

{#if $dailyEventStore}
  <div class="banner" role="status">
    <strong>{$dailyEventStore.title}</strong>
    <span>{$dailyEventStore.description}</span>
  </div>
{/if}

<style>
  .banner {
    margin-bottom: 16px;
    padding: 10px 12px;
    border-radius: 8px;
    background: linear-gradient(135deg, #1a2a4a, #2a1a4a);
    border: 1px solid #4466aa;
    display: flex;
    flex-direction: column;
    gap: 4px;
    font-size: 13px;
  }

  strong {
    color: #aaccff;
    font-size: 14px;
  }

  span {
    opacity: 0.85;
  }
</style>
