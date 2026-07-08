/**
 * Live Supabase integration smoke test — run with:
 *   npm run verify:supabase
 */
import { createClient } from '@supabase/supabase-js';
import ws from 'ws';

const url = process.env.VITE_SUPABASE_URL;
const key = process.env.VITE_SUPABASE_ANON_KEY;

if (!url || !key) {
  console.error('Missing VITE_SUPABASE_URL or VITE_SUPABASE_ANON_KEY');
  process.exit(1);
}

const results = [];

function pass(name, detail = '') {
  results.push({ name, ok: true, detail });
  console.log(`✓ ${name}${detail ? ` — ${detail}` : ''}`);
}

function fail(name, detail = '') {
  results.push({ name, ok: false, detail });
  console.error(`✗ ${name}${detail ? ` — ${detail}` : ''}`);
}

const anonClient = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
  realtime: { transport: ws },
});

const { data: remoteRows, error: remoteError } = await anonClient
  .from('remote_config')
  .select('key, value');
if (remoteError || !remoteRows?.length) {
  fail('remote_config read (anon)', remoteError?.message ?? 'no rows');
} else {
  pass('remote_config read (anon)', `${remoteRows.length} row(s)`);
}

const today = new Date().toISOString().slice(0, 10);
const { data: dailyRow, error: dailyError } = await anonClient
  .from('daily_events')
  .select('title')
  .eq('active_date', today)
  .maybeSingle();
if (dailyError || !dailyRow) {
  fail('daily_events read (anon)', dailyError?.message ?? 'no row for today');
} else {
  pass('daily_events read (anon)', dailyRow.title);
}

const { data: leaderboardRows, error: leaderboardReadError } = await anonClient
  .from('leaderboard_entries')
  .select('id')
  .limit(1);
if (leaderboardReadError) {
  fail('leaderboard read (anon)', leaderboardReadError.message);
} else {
  pass('leaderboard read (anon)', `${leaderboardRows?.length ?? 0} visible row(s)`);
}

const { data: authData, error: authError } = await anonClient.auth.signInAnonymously();
if (authError || !authData.user) {
  const hint = authError?.message?.includes('Anonymous sign-ins are disabled')
    ? 'Enable Anonymous Sign-Ins: Dashboard → Authentication → Providers → Anonymous'
    : (authError?.message ?? 'no user');
  fail('anonymous auth', hint);
  console.log('\nPartial verification complete — auth-gated checks skipped.');
  console.log('After enabling anonymous sign-ins, re-run for full cloud save + leaderboard tests.');
  process.exit(1);
}

const supabase = anonClient;
pass('anonymous auth', authData.user.id.slice(0, 8));

const { error: profileError } = await supabase.from('profiles').upsert(
  { id: authData.user.id, updated_at: new Date().toISOString() },
  { onConflict: 'id' },
);
if (profileError) fail('profiles upsert', profileError.message);
else pass('profiles upsert');

const saveBlob = {
  saveVersion: 2,
  player: {
    id: 'player',
    credits: 42,
    research: 0,
    salvageTokens: 0,
    sectorReached: 1,
    unlockedSectors: [1],
    lastSeenAt: Date.now(),
    hangarLevels: {},
    researchUnlockedIds: [],
    crewLevels: {},
    artifactVaultLevel: 0,
    updatedAt: Date.now(),
    localRevision: 1,
  },
  inventory: {
    id: 'inventory',
    ownedWeaponIds: [],
    ownedDroneIds: [],
    ownedSkinIds: ['skin_default'],
    equippedWeaponIds: [],
    equippedArtifactIds: ['broken_ai_core', 'quantum_battery'],
    equippedSkinIds: ['skin_default'],
    updatedAt: Date.now(),
    localRevision: 1,
  },
  settings: {
    id: 'settings',
    musicVolume: 1,
    effectsVolume: 1,
    uiVolume: 1,
    controlSensitivity: 0.5,
    colorblindMode: false,
    reducedFlash: false,
    reducedShake: false,
    adsRemoved: false,
    hasPremium: false,
    updatedAt: Date.now(),
    localRevision: 1,
  },
  statistics: {
    id: 'statistics',
    runsStarted: 1,
    runsWon: 0,
    runsLost: 1,
    highestWave: 2,
    highestSector: 1,
    totalEnemiesKilled: 10,
    totalCreditsEarned: 42,
    totalDamageDone: 500,
    adsWatched: 0,
    purchases: 0,
    bossesDefeated: 0,
    playTimeMs: 60_000,
    updatedAt: Date.now(),
    localRevision: 1,
  },
  artifacts: [],
  achievements: [],
};

const { error: cloudPushError } = await supabase.from('cloud_saves').upsert(
  {
    user_id: authData.user.id,
    save_version: 2,
    updated_at: new Date().toISOString(),
    local_revision: 1,
    credits: 42,
    sector_reached: 1,
    highest_wave: 2,
    save_blob: saveBlob,
  },
  { onConflict: 'user_id' },
);
if (cloudPushError) fail('cloud_saves push', cloudPushError.message);
else pass('cloud_saves push');

const { data: cloudRow, error: cloudPullError } = await supabase
  .from('cloud_saves')
  .select('credits, save_blob')
  .eq('user_id', authData.user.id)
  .maybeSingle();
if (cloudPullError || cloudRow?.credits !== 42) {
  fail('cloud_saves pull', cloudPullError?.message ?? `credits=${cloudRow?.credits}`);
} else {
  pass('cloud_saves pull', `credits=${cloudRow.credits}`);
}

const { data: sessionData } = await supabase.auth.getSession();
const token = sessionData.session?.access_token;
if (!token) {
  fail('leaderboard edge function', 'no access token');
} else {
  const response = await fetch(`${url}/functions/v1/submit-leaderboard-score`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      score: 1250,
      sector: 1,
      wave: 3,
      durationMs: 120_000,
      kills: 50,
    }),
  });
  if (!response.ok) {
    fail('leaderboard edge function', await response.text());
  } else {
    pass('leaderboard edge function');
  }
}

const { error: directInsertError } = await supabase.from('leaderboard_entries').insert({
  user_id: authData.user.id,
  score: 999999,
  sector: 1,
  wave: 1,
  duration_ms: 60_000,
});
if (directInsertError) {
  pass('leaderboard direct insert blocked', directInsertError.message);
} else {
  fail('leaderboard direct insert blocked', 'insert succeeded — RLS gap');
}

const failed = results.filter((r) => !r.ok);
console.log(`\n${results.length - failed.length}/${results.length} checks passed`);
process.exit(failed.length ? 1 : 0);
