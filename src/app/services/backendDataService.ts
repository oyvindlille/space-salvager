import type { ConfigRegistries } from '$game/config/loader';
import { writable } from 'svelte/store';
import { z } from 'zod';
import { loadGameConfig } from './configService';
import {
    applyRemoteConfigPatch,
    parseRemoteConfigRows,
    type RemoteConfigPatch,
} from './remoteConfigService';
import { getSupabaseClient, isOnline, isSupabaseConfigured } from './supabaseClient';

let cachedPatch: RemoteConfigPatch | undefined;

export function getCachedRemoteConfigPatch(): RemoteConfigPatch | undefined {
  return cachedPatch;
}

/** Fetches remote config rows and applies them over the bundled registry cache. */
export async function fetchAndApplyRemoteConfig(): Promise<RemoteConfigPatch | undefined> {
  if (!isSupabaseConfigured() || !isOnline()) return cachedPatch;

  const supabase = getSupabaseClient();
  if (!supabase) return cachedPatch;

  const { data, error } = await supabase.from('remote_config').select('key, value');
  if (error || !data?.length) {
    if (error) console.warn('[remote-config] fetch failed:', error.message);
    return cachedPatch;
  }

  const patch = parseRemoteConfigRows(data);
  cachedPatch = patch;

  // Re-load bundled config then apply patch so overrides always sit on top of local JSON.
  const registries = await loadGameConfig({ forceReload: true });
  applyRemoteConfigPatch(registries, patch);
  return patch;
}

export const dailyEventModifierSchema = z.object({
  stat: z.string(),
  modifierType: z.enum(['flat', 'percent']),
  amount: z.number(),
});

export const dailyEventSchema = z.object({
  id: z.string(),
  active_date: z.string(),
  title: z.string(),
  description: z.string(),
  modifiers: z.array(dailyEventModifierSchema).default([]),
  expires_at: z.string(),
});

export type DailyEvent = z.infer<typeof dailyEventSchema>;

let cachedDailyEvent: DailyEvent | undefined;

export const dailyEventStore = writable<DailyEvent | undefined>(undefined);

export function getActiveDailyEvent(): DailyEvent | undefined {
  return cachedDailyEvent;
}

/** Fetches today's server-defined event, if any. Falls back silently when offline. */
export async function fetchDailyEvent(): Promise<DailyEvent | undefined> {
  if (!isSupabaseConfigured() || !isOnline()) return cachedDailyEvent;

  const supabase = getSupabaseClient();
  if (!supabase) return cachedDailyEvent;

  const today = new Date().toISOString().slice(0, 10);
  const { data, error } = await supabase
    .from('daily_events')
    .select('id, active_date, title, description, modifiers, expires_at')
    .eq('active_date', today)
    .maybeSingle();

  if (error) {
    console.warn('[daily-event] fetch failed:', error.message);
    return cachedDailyEvent;
  }

  if (!data) {
    cachedDailyEvent = undefined;
    dailyEventStore.set(undefined);
    return undefined;
  }

  try {
    cachedDailyEvent = dailyEventSchema.parse(data);
    dailyEventStore.set(cachedDailyEvent);
    return cachedDailyEvent;
  } catch (err) {
    console.warn('[daily-event] invalid payload:', err);
    return cachedDailyEvent;
  }
}

/** Test helper — applies a patch without hitting Supabase. */
export function applyRemoteConfigPatchToRegistries(
  registries: ConfigRegistries,
  patch: RemoteConfigPatch,
): void {
  applyRemoteConfigPatch(registries, patch);
}
