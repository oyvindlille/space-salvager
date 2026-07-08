export type AnalyticsEventName =
  'tutorial_complete' | 'ad_watched' | 'purchase' | 'run_ended' | 'boss_defeated' | 'app_open';

export interface AnalyticsService {
  logEvent(name: AnalyticsEventName, params?: Record<string, string | number | boolean>): void;
}

/** Dev/web mock — logs to console; Firebase Analytics lands with native packaging in Phase 8. */
export function createMockAnalyticsService(): AnalyticsService {
  return {
    logEvent(name, params) {
      if (import.meta.env.DEV) {
        console.debug('[analytics]', name, params ?? {});
      }
    },
  };
}

let activeService: AnalyticsService = createMockAnalyticsService();

export function getAnalyticsService(): AnalyticsService {
  return activeService;
}

export function configureAnalyticsService(service: AnalyticsService): void {
  activeService = service;
}

export function logAnalyticsEvent(
  name: AnalyticsEventName,
  params?: Record<string, string | number | boolean>,
): void {
  activeService.logEvent(name, params);
}
