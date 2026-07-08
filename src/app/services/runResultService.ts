import { metaStore } from '$app/stores/metaStore';
import { playerStore } from '$app/stores/playerStore';
import { db } from '$game/save/dexie';
import type { RunHistoryRecord } from '$game/save/schema';
import { logAnalyticsEvent } from './analyticsService';
import { commandBridge, eventBridge, type RunEndedPayload } from './gameBridge';
import { submitLeaderboardScore } from './leaderboardService';
import { evaluateAchievements } from './statsTracker';

/**
 * Bridges `gameBridge` run lifecycle events to persistence: increments Statistics on start,
 * writes a RunHistory record and credits Credits on end. Kept separate from `saveOrchestrator`
 * since it reacts to gameplay events rather than app lifecycle events.
 */
export function initRunResultService(): void {
  commandBridge.on('start-run', () => {
    void metaStore.recordRunStarted();
  });

  eventBridge.on('run-ended', (summary) => {
    void handleRunEnded(summary);
  });
}

async function handleRunEnded(summary: RunEndedPayload): Promise<void> {
  const now = Date.now();
  const record: RunHistoryRecord = {
    id: `run_${now}_${Math.random().toString(36).slice(2, 8)}`,
    startedAt: now - summary.durationMs,
    durationMs: summary.durationMs,
    waveReached: summary.waveReached,
    sector: 1,
    kills: summary.kills,
    creditsEarned: summary.creditsEarned,
    result: 'lost',
    updatedAt: now,
    localRevision: 0,
  };

  await db.runHistory.put(record);
  await Promise.all([
    playerStore.addCredits(summary.creditsEarned),
    metaStore.recordRunResult(summary),
  ]);
  await evaluateAchievements();
  void submitLeaderboardScore({ summary });
  logAnalyticsEvent('run_ended', {
    wave: summary.waveReached,
    kills: summary.kills,
    credits: summary.creditsEarned,
    duration_ms: summary.durationMs,
  });
}
