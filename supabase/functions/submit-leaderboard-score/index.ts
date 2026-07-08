// Supabase Edge Function — validates client-submitted run scores before insert.
// Uses service role for insert so clients cannot bypass plausibility checks via direct REST.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const MAX_DURATION_MS = 4 * 60 * 60 * 1000;
const MAX_WAVE = 100;
const MAX_SECTOR = 20;
const MAX_KILLS = 50_000;

interface SubmitPayload {
  score: number;
  sector: number;
  wave: number;
  durationMs: number;
  kills: number;
  displayName?: string;
}

function isPlausible(payload: SubmitPayload): boolean {
  if (!Number.isFinite(payload.score) || payload.score < 0 || payload.score > 10_000_000) {
    return false;
  }
  if (payload.sector < 1 || payload.sector > MAX_SECTOR) return false;
  if (payload.wave < 1 || payload.wave > MAX_WAVE) return false;
  if (payload.durationMs < 30_000 || payload.durationMs > MAX_DURATION_MS) return false;
  if (payload.kills < 0 || payload.kills > MAX_KILLS) return false;
  const killsPerMinute = payload.kills / (payload.durationMs / 60_000);
  return killsPerMinute <= 500;
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const authHeader = req.headers.get('Authorization');
  if (!authHeader) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL') ?? '';
  const supabaseAnonKey = Deno.env.get('SUPABASE_ANON_KEY') ?? '';
  const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';

  if (!supabaseUrl || !supabaseAnonKey || !serviceRoleKey) {
    return new Response(JSON.stringify({ error: 'Server misconfigured' }), { status: 500 });
  }

  const authClient = createClient(supabaseUrl, supabaseAnonKey, {
    global: { headers: { Authorization: authHeader } },
  });

  const {
    data: { user },
    error: authError,
  } = await authClient.auth.getUser();
  if (authError || !user) {
    return new Response(JSON.stringify({ error: 'Unauthorized' }), { status: 401 });
  }

  let payload: SubmitPayload;
  try {
    payload = await req.json();
  } catch {
    return new Response(JSON.stringify({ error: 'Invalid JSON' }), { status: 400 });
  }

  if (!isPlausible(payload)) {
    return new Response(JSON.stringify({ error: 'Implausible run stats' }), { status: 422 });
  }

  const adminClient = createClient(supabaseUrl, serviceRoleKey);
  const { error: insertError } = await adminClient.from('leaderboard_entries').insert({
    user_id: user.id,
    display_name: payload.displayName ?? null,
    score: Math.floor(payload.score),
    sector: payload.sector,
    wave: payload.wave,
    duration_ms: payload.durationMs,
  });

  if (insertError) {
    return new Response(JSON.stringify({ error: insertError.message }), { status: 500 });
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: { 'Content-Type': 'application/json' },
  });
});
