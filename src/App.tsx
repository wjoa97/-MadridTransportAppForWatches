import { useCallback, useEffect, useState } from 'react';
import {
  CompanionPanel,
  type CompanionSection,
} from './components/CompanionPanel.tsx';
import { WatchBezel } from './components/WatchBezel.tsx';
import { WatchInterface, type WatchScreen } from './components/WatchInterface.tsx';
import { MADRID_STOPS } from './data/madridStops.ts';
import type {
  FavoriteStop,
  MadridStop,
  StopArrivalsResponse,
  TransitMode,
  WatchSettings,
} from './types/transit.ts';
import {
  loadFavorites,
  loadRecents,
  loadWatchSettings,
  saveFavorites,
  saveRecents,
  saveWatchSettings,
} from './utils/storage.ts';

function getMadridClock(): string {
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(new Date());
}

function shouldStartInWatchMode(): boolean {
  if (typeof window === 'undefined') return false;
  const params = new URLSearchParams(window.location.search);
  if (params.get('watch') === '1') return true;
  return window.innerWidth <= 480 && window.innerHeight <= 520;
}

export default function App() {
  const [favorites, setFavorites] = useState<FavoriteStop[]>(() =>
    loadFavorites(),
  );
  const [recents, setRecents] = useState<string[]>(() => loadRecents());
  const [settings, setSettings] = useState<WatchSettings>(() =>
    loadWatchSettings(),
  );

  const [selectedStopId, setSelectedStopId] = useState<string>(
    () => loadFavorites()[0]?.stopId ?? '3355',
  );
  const [watchScreen, setWatchScreen] = useState<WatchScreen>('favorites');
  const [companionSection, setCompanionSection] =
    useState<CompanionSection>('favorites');
  const [isFullscreenWatch, setIsFullscreenWatch] = useState<boolean>(() =>
    shouldStartInWatchMode(),
  );

  const [arrivals, setArrivals] = useState<StopArrivalsResponse | null>(null);
  const [tilePreviews, setTilePreviews] = useState<
    Record<string, StopArrivalsResponse>
  >({});
  const [loadingArrivals, setLoadingArrivals] = useState<boolean>(false);
  const [arrivalsError, setArrivalsError] = useState<string | null>(null);

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchMode, setSearchMode] = useState<TransitMode | 'all'>('all');
  const [searchResults, setSearchResults] =
    useState<MadridStop[]>(MADRID_STOPS);
  const [loadingSearch, setLoadingSearch] = useState<boolean>(false);

  const [emtLiveConfigured, setEmtLiveConfigured] = useState<boolean>(false);
  const [madridClock, setMadridClock] = useState<string>(() =>
    getMadridClock(),
  );

  useEffect(() => {
    const timer = window.setInterval(() => {
      setMadridClock(getMadridClock());
    }, 15_000);
    return () => window.clearInterval(timer);
  }, []);

  useEffect(() => {
    fetch('/api/config/status')
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { emtLiveConfigured?: boolean } | null) => {
        if (data && typeof data.emtLiveConfigured === 'boolean') {
          setEmtLiveConfigured(data.emtLiveConfigured);
        }
      })
      .catch(() => {
        // ignore network hiccup on status probe
      });
  }, []);

  const fetchStopArrivals = useCallback(async (stopId: string) => {
    setLoadingArrivals(true);
    setArrivalsError(null);
    try {
      const res = await fetch(
        `/api/stops/${encodeURIComponent(stopId)}/arrivals`,
      );
      if (!res.ok) {
        throw new Error('No se pudieron obtener los tiempos de la parada.');
      }
      const data = (await res.json()) as StopArrivalsResponse;
      setArrivals(data);
      setTilePreviews((prev) => ({ ...prev, [stopId]: data }));
    } catch (err) {
      setArrivalsError(
        err instanceof Error
          ? err.message
          : 'Error al consultar la parada.',
      );
    } finally {
      setLoadingArrivals(false);
    }
  }, []);

  const refreshFavoritePreviews = useCallback(async (favList: FavoriteStop[]) => {
    const targets = favList.slice(0, 6);
    const entries = await Promise.all(
      targets.map(async (fav) => {
        try {
          const res = await fetch(
            `/api/stops/${encodeURIComponent(fav.stopId)}/arrivals`,
          );
          if (!res.ok) return null;
          const data = (await res.json()) as StopArrivalsResponse;
          return [fav.stopId, data] as const;
        } catch {
          return null;
        }
      }),
    );

    setTilePreviews((prev) => {
      const next = { ...prev };
      for (const entry of entries) {
        if (entry) {
          next[entry[0]] = entry[1];
        }
      }
      return next;
    });
  }, []);

  useEffect(() => {
    void fetchStopArrivals(selectedStopId);
  }, [selectedStopId, fetchStopArrivals]);

  useEffect(() => {
    void refreshFavoritePreviews(favorites);
  }, [favorites, refreshFavoritePreviews]);

  useEffect(() => {
    const intervalMs = Math.max(10, settings.autoRefreshSeconds) * 1000;
    const id = window.setInterval(() => {
      void fetchStopArrivals(selectedStopId);
      void refreshFavoritePreviews(favorites);
    }, intervalMs);
    return () => window.clearInterval(id);
  }, [
    selectedStopId,
    favorites,
    settings.autoRefreshSeconds,
    fetchStopArrivals,
    refreshFavoritePreviews,
  ]);

  useEffect(() => {
    let cancelled = false;
    setLoadingSearch(true);
    const params = new URLSearchParams();
    if (searchQuery.trim()) params.set('q', searchQuery.trim());
    if (searchMode !== 'all') params.set('mode', searchMode);

    fetch(`/api/stops?${params.toString()}`)
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { stops?: MadridStop[] } | null) => {
        if (!cancelled && data?.stops) {
          setSearchResults(data.stops);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSearchResults(MADRID_STOPS);
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingSearch(false);
      });

    return () => {
      cancelled = true;
    };
  }, [searchQuery, searchMode]);

  const handleSelectStop = (stopId: string) => {
    setSelectedStopId(stopId);
    setWatchScreen('detail');
    setRecents((prev) => {
      const next = [stopId, ...prev.filter((id) => id !== stopId)].slice(0, 6);
      saveRecents(next);
      return next;
    });
  };

  const handleToggleFavorite = (
    stopId: string,
    alias?: string,
    mode: TransitMode = 'emt',
  ) => {
    setFavorites((prev) => {
      const exists = prev.some((f) => f.stopId === stopId);
      const next = exists
        ? prev.filter((f) => f.stopId !== stopId)
        : [
            ...prev,
            {
              stopId,
              alias: alias ?? `Parada ${stopId}`,
              mode,
              pinnedToTile: prev.filter((f) => f.pinnedToTile).length < 3,
            },
          ];
      saveFavorites(next);
      return next;
    });
  };

  const handleRenameFavorite = (stopId: string, alias: string) => {
    setFavorites((prev) => {
      const next = prev.map((f) =>
        f.stopId === stopId ? { ...f, alias } : f,
      );
      saveFavorites(next);
      return next;
    });
  };

  const handleTogglePinTile = (stopId: string) => {
    setFavorites((prev) => {
      const next = prev.map((f) =>
        f.stopId === stopId ? { ...f, pinnedToTile: !f.pinnedToTile } : f,
      );
      saveFavorites(next);
      return next;
    });
  };

  const handleUpdateSettings = (patch: Partial<WatchSettings>) => {
    setSettings((prev) => {
      const next = { ...prev, ...patch };
      saveWatchSettings(next);
      return next;
    });
  };

  if (isFullscreenWatch) {
    return (
      <main className="w-screen h-screen bg-black flex items-center justify-center overflow-hidden">
        <div
          className={`w-full h-full sm:w-[420px] sm:h-[420px] bg-black overflow-hidden ${
            settings.shape === 'round'
              ? 'sm:rounded-full sm:border sm:border-white/15'
              : 'sm:rounded-[56px] sm:border sm:border-white/15'
          }`}
        >
          <WatchInterface
            screen={watchScreen}
            onChangeScreen={setWatchScreen}
            favorites={favorites}
            recents={recents}
            selectedStopId={selectedStopId}
            arrivals={arrivals}
            tilePreviews={tilePreviews}
            loading={loadingArrivals}
            error={arrivalsError}
            settings={settings}
            madridClock={madridClock}
            isFullscreenWatch={true}
            onSelectStop={handleSelectStop}
            onRefreshStop={() => void fetchStopArrivals(selectedStopId)}
            onToggleFavorite={handleToggleFavorite}
            onExitFullscreen={() => setIsFullscreenWatch(false)}
          />
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#0B0C0E] text-[#F3F4F6] flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-white/10 bg-[#0E1014]/90 backdrop-blur-md sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a
            href="/"
            className="text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0"
          >
            BusWatch Madrid
          </a>

          <nav
            aria-label="Navegación principal"
            className="hidden md:flex items-center gap-6 text-sm font-medium text-white/70"
          >
            {(
              [
                { id: 'favorites', label: 'Favoritos' },
                { id: 'detail', label: 'Tiempos parada' },
                { id: 'search', label: 'Buscar parada' },
                { id: 'sync', label: 'Sincronizar reloj' },
              ] as const
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setCompanionSection(item.id)}
                className={`py-1 border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  companionSection === item.id
                    ? 'border-[#E14B56] text-white'
                    : 'border-transparent hover:text-white hover:border-white/25'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => setIsFullscreenWatch(true)}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-[#E14B56] hover:bg-[#EB5A65] text-xs font-semibold text-white whitespace-nowrap shrink-0 transition-colors"
            >
              Modo reloj
            </button>
          </div>
        </div>
      </header>

      {/* Main Two-Column Wear OS Watch + Companion Workspace */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10">
        <div className="grid grid-cols-1 lg:grid-cols-[440px_1fr] gap-8 lg:gap-12 items-start">
          {/* Left Column: Interactive Wear OS Smartwatch */}
          <section
            aria-label="Vista previa del reloj Wear OS"
            className="lg:sticky lg:top-24 flex flex-col items-center"
          >
            <div className="w-full mb-5 text-center lg:text-left">
              <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-white [text-wrap:balance]">
                Tu transporte de Madrid en la muñeca
              </h1>
              <p className="text-sm text-white/60 mt-1.5">
                Tiempos de autobús EMT e Interurbanos listos para Wear OS.
              </p>
            </div>

            <WatchBezel
              settings={settings}
              onUpdateSettings={handleUpdateSettings}
              onOpenFullscreen={() => setIsFullscreenWatch(true)}
              onCrownHome={() => setWatchScreen('favorites')}
              onSideTile={() => setWatchScreen('tile')}
              screen={watchScreen}
            >
              <WatchInterface
                screen={watchScreen}
                onChangeScreen={setWatchScreen}
                favorites={favorites}
                recents={recents}
                selectedStopId={selectedStopId}
                arrivals={arrivals}
                tilePreviews={tilePreviews}
                loading={loadingArrivals}
                error={arrivalsError}
                settings={settings}
                madridClock={madridClock}
                isFullscreenWatch={false}
                onSelectStop={handleSelectStop}
                onRefreshStop={() => void fetchStopArrivals(selectedStopId)}
                onToggleFavorite={handleToggleFavorite}
              />
            </WatchBezel>
          </section>

          {/* Right Column: Madrid Transporte Companion Manager */}
          <section aria-label="Gestión de paradas y tiempos">
            <CompanionPanel
              activeSection={companionSection}
              onChangeSection={setCompanionSection}
              favorites={favorites}
              recents={recents}
              selectedStopId={selectedStopId}
              arrivals={arrivals}
              tilePreviews={tilePreviews}
              loadingArrivals={loadingArrivals}
              arrivalsError={arrivalsError}
              searchQuery={searchQuery}
              searchMode={searchMode}
              searchResults={searchResults}
              loadingSearch={loadingSearch}
              emtLiveConfigured={emtLiveConfigured}
              settings={settings}
              onSearchQueryChange={setSearchQuery}
              onSearchModeChange={setSearchMode}
              onSelectStop={handleSelectStop}
              onRefreshArrivals={() => void fetchStopArrivals(selectedStopId)}
              onToggleFavorite={handleToggleFavorite}
              onRenameFavorite={handleRenameFavorite}
              onTogglePinTile={handleTogglePinTile}
              onUpdateSettings={handleUpdateSettings}
            />
          </section>
        </div>
      </main>
    </div>
  );
}
