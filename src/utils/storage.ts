import { DEFAULT_FAVORITES } from '../data/madridStops.ts';
import type { FavoriteStop, WatchSettings } from '../types/transit.ts';

const FAVORITES_KEY = 'buswatch_madrid_favorites_v1';
const RECENTS_KEY = 'buswatch_madrid_recents_v1';
const SETTINGS_KEY = 'buswatch_madrid_settings_v1';

export const DEFAULT_WATCH_SETTINGS: WatchSettings = {
  shape: 'round',
  ambientMode: false,
  autoRefreshSeconds: 30,
  showScheduledOnWatch: true,
};

export function loadFavorites(): FavoriteStop[] {
  try {
    const params = new URLSearchParams(window.location.search);
    const syncParam = params.get('favs');
    if (syncParam) {
      const decoded = JSON.parse(decodeURIComponent(atob(syncParam))) as FavoriteStop[];
      if (Array.isArray(decoded) && decoded.length > 0) {
        localStorage.setItem(FAVORITES_KEY, JSON.stringify(decoded));
        return decoded;
      }
    }
    const raw = localStorage.getItem(FAVORITES_KEY);
    if (!raw) return DEFAULT_FAVORITES;
    const parsed = JSON.parse(raw) as FavoriteStop[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : DEFAULT_FAVORITES;
  } catch {
    return DEFAULT_FAVORITES;
  }
}

export function saveFavorites(favorites: FavoriteStop[]): void {
  try {
    localStorage.setItem(FAVORITES_KEY, JSON.stringify(favorites));
  } catch {
    // ignore quota errors
  }
}

export function loadRecents(): string[] {
  try {
    const raw = localStorage.getItem(RECENTS_KEY);
    if (!raw) return ['3355', '2516', '3356'];
    const parsed = JSON.parse(raw) as string[];
    return Array.isArray(parsed) ? parsed : ['3355', '2516', '3356'];
  } catch {
    return ['3355', '2516', '3356'];
  }
}

export function saveRecents(recents: string[]): void {
  try {
    localStorage.setItem(RECENTS_KEY, JSON.stringify(recents.slice(0, 8)));
  } catch {
    // ignore
  }
}

export function loadWatchSettings(): WatchSettings {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_WATCH_SETTINGS;
    return { ...DEFAULT_WATCH_SETTINGS, ...(JSON.parse(raw) as Partial<WatchSettings>) };
  } catch {
    return DEFAULT_WATCH_SETTINGS;
  }
}

export function saveWatchSettings(settings: WatchSettings): void {
  try {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));
  } catch {
    // ignore
  }
}

export function buildWatchSyncUrl(favorites: FavoriteStop[]): string {
  const url = new URL(window.location.href);
  url.searchParams.set('watch', '1');
  try {
    const encoded = btoa(encodeURIComponent(JSON.stringify(favorites)));
    url.searchParams.set('favs', encoded);
  } catch {
    // skip encoding if unavailable
  }
  return url.toString();
}
