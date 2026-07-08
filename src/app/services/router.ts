import { navigationStore, type RoutePath, TAB_BAR_ROUTES } from '$app/stores/navigationStore';
import { get } from 'svelte/store';

function normalizeHash(hash: string): RoutePath {
  const path = (hash.replace(/^#/, '') || '/') as RoutePath;
  const valid: RoutePath[] = [
    '/',
    '/loadout',
    '/base',
    '/shop',
    '/inventory',
    '/settings',
    '/achievements',
    '/statistics',
  ];
  return valid.includes(path) ? path : '/';
}

/** Navigates to a route, updating the hash and navigation store. */
export function navigate(path: RoutePath): void {
  const current = normalizeHash(window.location.hash);
  if (current === path) return;
  window.location.hash = path;
  navigationStore.setPath(path);
}

/** Reads the current route from the hash. */
export function currentRoute(): RoutePath {
  return normalizeHash(window.location.hash);
}

/** Whether the bottom tab bar should be visible for the current route. */
export function showTabBar(path: RoutePath): boolean {
  return TAB_BAR_ROUTES.includes(path);
}

let initialized = false;

/** Wires hashchange → navigationStore and seeds the initial route on boot. */
export function initRouter(): void {
  if (initialized) return;
  initialized = true;

  const sync = () => navigationStore.setPath(normalizeHash(window.location.hash));
  window.addEventListener('hashchange', sync);

  if (!window.location.hash) {
    window.location.hash = '/';
  } else {
    sync();
  }
}

/** Returns the active route path from the store (for components that need reactivity). */
export function getActivePath(): RoutePath {
  return get(navigationStore).path;
}
