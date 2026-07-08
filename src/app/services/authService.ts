import { getSupabaseClient, isOnline, isSupabaseConfigured } from './supabaseClient';

export interface AuthState {
  userId: string;
  isAnonymous: boolean;
}

let cachedAuth: AuthState | undefined;

export function getAuthState(): AuthState | undefined {
  return cachedAuth;
}

/**
 * Ensures an anonymous Supabase session on first launch. Never blocks offline play — returns
 * undefined when Supabase isn't configured or the network is unavailable.
 */
export async function ensureAnonymousAuth(): Promise<AuthState | undefined> {
  if (!isSupabaseConfigured() || !isOnline()) return cachedAuth;

  const supabase = getSupabaseClient();
  if (!supabase) return undefined;

  const { data: sessionData } = await supabase.auth.getSession();
  if (sessionData.session?.user) {
    cachedAuth = {
      userId: sessionData.session.user.id,
      isAnonymous: sessionData.session.user.is_anonymous ?? true,
    };
    return cachedAuth;
  }

  const { data, error } = await supabase.auth.signInAnonymously();
  if (error || !data.user) {
    const hint =
      error?.message?.includes('Anonymous sign-ins are disabled')
        ? ' — enable Anonymous Sign-Ins in Supabase Dashboard → Authentication → Providers'
        : '';
    console.warn('[auth] anonymous sign-in failed:', `${error?.message ?? 'unknown'}${hint}`);
    return undefined;
  }

  cachedAuth = {
    userId: data.user.id,
    isAnonymous: data.user.is_anonymous ?? true,
  };

  // Upsert a profile row for leaderboard display name resolution later.
  await supabase.from('profiles').upsert(
    {
      id: data.user.id,
      updated_at: new Date().toISOString(),
    },
    { onConflict: 'id' },
  );

  return cachedAuth;
}
