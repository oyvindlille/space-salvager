<script lang="ts">
  export let variant: 'primary' | 'secondary' | 'danger' = 'primary';
  export let disabled = false;
  export let fullWidth = false;
  export let title: string | undefined = undefined;
  export let type: 'button' | 'submit' = 'button';
</script>

<button {type} class="btn {variant}" class:full-width={fullWidth} {disabled} {title} on:click>
  <slot />
</button>

<style>
  .btn {
    min-height: 44px;
    padding: 10px 18px;
    border-radius: 8px;
    border: none;
    font-weight: 600;
    font-size: 15px;
    cursor: pointer;
    transition: opacity 0.15s;
  }

  .btn:disabled {
    background: #445 !important;
    color: #99a !important;
    cursor: not-allowed;
    opacity: 0.85;
  }

  .primary {
    background: #66ccff;
    color: #05050a;
  }

  .secondary {
    background: rgba(255, 255, 255, 0.12);
    color: #fff;
  }

  .danger {
    background: #ff6b6b;
    color: #05050a;
  }

  .full-width {
    width: 100%;
  }
</style>
