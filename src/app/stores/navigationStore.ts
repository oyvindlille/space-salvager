import { writable } from 'svelte/store';

export type TabId = 'play' | 'base' | 'shop' | 'inventory' | 'settings';

export type RoutePath =
  | '/'
  | '/loadout'
  | '/base'
  | '/shop'
  | '/inventory'
  | '/settings'
  | '/achievements'
  | '/statistics';

export type BaseTabId =
  'hangar' | 'research' | 'drones' | 'weapons' | 'artifacts' | 'crew' | 'prestige';

export interface NavigationState {
  path: RoutePath;
  baseTab: BaseTabId;
}

const BASE_TAB_KEY = 'space-salvager:base-tab';

function readPersistedBaseTab(): BaseTabId {
  try {
    const stored = localStorage.getItem(BASE_TAB_KEY);
    if (
      stored === 'hangar' ||
      stored === 'research' ||
      stored === 'drones' ||
      stored === 'weapons' ||
      stored === 'artifacts' ||
      stored === 'crew' ||
      stored === 'prestige'
    ) {
      return stored;
    }
  } catch {
    // localStorage unavailable (SSR/tests) — fall through to default.
  }
  return 'hangar';
}

function createNavigationStore() {
  const { subscribe, update, set } = writable<NavigationState>({
    path: '/',
    baseTab: readPersistedBaseTab(),
  });

  function setBaseTab(tab: BaseTabId): void {
    try {
      localStorage.setItem(BASE_TAB_KEY, tab);
    } catch {
      // ignore
    }
    update((state) => ({ ...state, baseTab: tab }));
  }

  function setPath(path: RoutePath): void {
    update((state) => ({ ...state, path }));
  }

  return { subscribe, set, setPath, setBaseTab };
}

export const navigationStore = createNavigationStore();

/** Routes that show the bottom tab bar. */
export const TAB_BAR_ROUTES: RoutePath[] = ['/', '/base', '/shop', '/inventory', '/settings'];

export function tabForPath(path: RoutePath): TabId | undefined {
  switch (path) {
    case '/':
      return 'play';
    case '/base':
      return 'base';
    case '/shop':
      return 'shop';
    case '/inventory':
      return 'inventory';
    case '/settings':
      return 'settings';
    default:
      return undefined;
  }
}

export function pathForTab(tab: TabId): RoutePath {
  switch (tab) {
    case 'play':
      return '/';
    case 'base':
      return '/base';
    case 'shop':
      return '/shop';
    case 'inventory':
      return '/inventory';
    case 'settings':
      return '/settings';
  }
}
