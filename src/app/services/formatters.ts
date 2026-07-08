/** Formats large currency values for HUD/menus (e.g. 1.2K, 3.4M). */
export function formatCurrency(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${trimTrailingZero(value / 1_000_000_000)}B`;
  if (abs >= 1_000_000) return `${trimTrailingZero(value / 1_000_000)}M`;
  if (abs >= 1_000) return `${trimTrailingZero(value / 1_000)}K`;
  return Math.round(value).toString();
}

function trimTrailingZero(n: number): string {
  const fixed = n.toFixed(1);
  return fixed.endsWith('.0') ? fixed.slice(0, -2) : fixed;
}

/** Formats elapsed milliseconds as m:ss (or h:mm:ss for long durations). */
export function formatDuration(ms: number): string {
  const totalSeconds = Math.floor(Math.max(0, ms) / 1000);
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  if (hours > 0) {
    return `${hours}:${minutes.toString().padStart(2, '0')}:${seconds.toString().padStart(2, '0')}`;
  }
  return `${minutes}:${seconds.toString().padStart(2, '0')}`;
}
