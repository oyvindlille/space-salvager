import { getAuthState } from './authService';
import type { RunEndedPayload } from './gameBridge';
import { getSupabaseClient, isOnline, isSupabaseConfigured } from './supabaseClient';

export interface LeaderboardScoreInput {
  summary: RunEndedPayload;
  sector?: number;
}

/** Computes a simple leaderboard score from run stats — server validates plausibility. */
export function computeLeaderboardScore(summary: RunEndedPayload, sector = 1): number {
  return Math.floor(
    summary.kills * 10 + summary.waveReached * 100 + sector * 500 + summary.durationMs / 1000,
  );
}

/**
 * Submits a run summary to the leaderboard Edge Function. No-op when offline/unconfigured —
 * gameplay never depends on this succeeding.
 */
export async function submitLeaderboardScore(input: LeaderboardScoreInput): Promise<boolean> {
  if (!isSupabaseConfigured() || !isOnline()) return false;

  const auth = getAuthState();
  if (!auth) return false;

  const supabase = getSupabaseClient();
  if (!supabase) return false;

  const sector = input.sector ?? 1;
  const score = computeLeaderboardScore(input.summary, sector);

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) return false;

  const baseUrl = import.meta.env.VITE_SUPABASE_URL;
  if (!baseUrl) return false;

  try {
    const response = await fetch(`${baseUrl}/functions/v1/submit-leaderboard-score`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        score,
        sector,
        wave: input.summary.waveReached,
        durationMs: input.summary.durationMs,
        kills: input.summary.kills,
      }),
    });

    if (!response.ok) {
      console.warn('[leaderboard] submit failed:', await response.text());
      return false;
    }

    return true;
  } catch (err) {
    console.warn('[leaderboard] submit error:', err);
    return false;
  }
}
