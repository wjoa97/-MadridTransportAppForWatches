import {
  ArrowLeft,
  Clock,
  Delete,
  Hash,
  Heart,
  LayoutGrid,
  RefreshCw,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type {
  FavoriteStop,
  StopArrivalsResponse,
  WatchSettings,
} from '../types/transit.ts';
import { LinePlate, ModeBadgeIcon } from './ModeIcon.tsx';

export type WatchScreen = 'favorites' | 'tile' | 'detail' | 'keypad' | 'recents';

interface WatchInterfaceProps {
  screen: WatchScreen;
  onChangeScreen: (screen: WatchScreen) => void;
  favorites: FavoriteStop[];
  recents: string[];
  selectedStopId: string;
  arrivals: StopArrivalsResponse | null;
  tilePreviews: Record<string, StopArrivalsResponse>;
  loading: boolean;
  error: string | null;
  settings: WatchSettings;
  madridClock: string;
  isFullscreenWatch: boolean;
  onSelectStop: (stopId: string) => void;
  onRefreshStop: () => void;
  onToggleFavorite: (stopId: string, alias?: string) => void;
  onExitFullscreen?: () => void;
}

export function WatchInterface({
  screen,
  onChangeScreen,
  favorites,
  recents,
  selectedStopId,
  arrivals,
  tilePreviews,
  loading,
  error,
  settings,
  madridClock,
  isFullscreenWatch,
  onSelectStop,
  onRefreshStop,
  onToggleFavorite,
  onExitFullscreen,
}: WatchInterfaceProps) {
  const [keypadValue, setKeypadValue] = useState('');
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, behavior: 'smooth' });
    }
  }, [screen, selectedStopId]);

  const isRound = settings.shape === 'round';
  const isFav = favorites.some((f) => f.stopId === selectedStopId);
  const pinnedFavorites = favorites.filter((f) => f.pinnedToTile).slice(0, 3);
  const tileList =
    pinnedFavorites.length > 0 ? pinnedFavorites : favorites.slice(0, 3);

  const openStopDetail = (stopId: string) => {
    onSelectStop(stopId);
    onChangeScreen('detail');
  };

  const handleKeypadSubmit = () => {
    const trimmed = keypadValue.trim();
    if (!trimmed) return;
    setKeypadValue('');
    openStopDetail(trimmed);
  };

  const ambientClass = settings.ambientMode
    ? 'opacity-65 saturate-0 contrast-90'
    : 'opacity-100';

  return (
    <div
      className={`relative w-full h-full bg-black text-white select-none overflow-hidden flex flex-col ${ambientClass} transition-all duration-200`}
    >
      {/* Ultra-compact Top Clock Strip */}
      <div
        className={`shrink-0 flex items-center justify-center bg-gradient-to-b from-[#9B3B42]/40 to-transparent ${
          isRound ? 'pt-3 pb-1 px-12' : 'pt-2 pb-1 px-4'
        }`}
      >
        <span className="text-sm font-mono font-bold text-white/95 tabular-nums tracking-tight">
          {madridClock}
        </span>
      </div>

      {/* Scrollable Wear OS Canvas */}
      <div
        ref={scrollRef}
        className={`flex-1 overflow-y-auto wear-scroll ${
          isRound ? 'px-5 pb-10' : 'px-3 pb-6'
        }`}
      >
        {/* FAVORITES HOME (COMPACT & BIG READABLE CHIPS) */}
        {screen === 'favorites' && (
          <div className="flex flex-col gap-2 pt-0.5">
            {/* Compact Quick Action Bar */}
            <div className="flex items-center justify-center gap-2 pb-1">
              <button
                type="button"
                onClick={() => onChangeScreen('tile')}
                aria-label="Tarjeta rápida"
                className="min-h-[44px] px-3.5 rounded-full bg-[#1C1F26] hover:bg-[#282C36] active:scale-95 flex items-center gap-1.5 text-sm font-bold text-[#F06B74]"
              >
                <LayoutGrid className="w-4 h-4" />
                <span>Tarjeta</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeScreen('keypad')}
                aria-label="Introducir código de parada"
                className="min-h-[44px] px-3.5 rounded-full bg-[#E14B56] hover:bg-[#EB5A65] active:scale-95 flex items-center gap-1.5 text-sm font-bold text-white"
              >
                <Hash className="w-4 h-4" />
                <span>Código</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeScreen('recents')}
                aria-label="Recientes"
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#1C1F26] hover:bg-[#282C36] active:scale-95 flex items-center justify-center text-white/85"
              >
                <Clock className="w-4 h-4" />
              </button>
            </div>

            {favorites.map((fav) => {
              const preview = tilePreviews[fav.stopId];
              const topArrival = preview?.realTime?.[0];

              return (
                <button
                  key={fav.stopId}
                  type="button"
                  onClick={() => openStopDetail(fav.stopId)}
                  className="w-full min-h-[60px] rounded-full bg-[#171A21] hover:bg-[#222630] active:scale-[0.98] px-3.5 py-2 flex items-center gap-3 text-left transition-transform"
                >
                  <ModeBadgeIcon mode={fav.mode} size="sm" />
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-bold text-white truncate leading-tight">
                      {fav.alias}
                    </div>
                    <div className="text-xs font-mono font-semibold text-[#7AA8E0] tabular-nums mt-0.5">
                      {fav.stopId}
                      {topArrival ? ` · L${topArrival.line}` : ''}
                    </div>
                  </div>
                  <div className="text-right shrink-0 pr-1">
                    <span className="text-lg font-mono font-extrabold text-[#66C282] tabular-nums">
                      {topArrival
                        ? topArrival.minutes === 0
                          ? 'Ya'
                          : `${topArrival.minutes}m`
                        : '—'}
                    </span>
                  </div>
                </button>
              );
            })}

            {isFullscreenWatch && onExitFullscreen && (
              <button
                type="button"
                onClick={onExitFullscreen}
                className="mt-1 min-h-[44px] rounded-full bg-[#14161B] text-xs font-semibold text-white/70 hover:text-white px-4 py-2"
              >
                Salir de modo reloj
              </button>
            )}
          </div>
        )}

        {/* WEAR OS TILE (3 PINNED STOPS - GLANCEABLE AT ARM'S LENGTH) */}
        {screen === 'tile' && (
          <div className="flex flex-col gap-2 pt-0.5">
            <div className="flex items-center justify-between px-2">
              <button
                type="button"
                onClick={() => onChangeScreen('favorites')}
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#1C1F26] flex items-center justify-center text-white"
                aria-label="Volver"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-bold text-white">Tarjeta</span>
              <button
                type="button"
                onClick={onRefreshStop}
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#1C1F26] flex items-center justify-center text-white"
                aria-label="Actualizar"
              >
                <RefreshCw
                  className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                />
              </button>
            </div>

            {tileList.map((fav) => {
              const preview = tilePreviews[fav.stopId];
              const top = preview?.realTime?.[0];

              return (
                <button
                  key={fav.stopId}
                  type="button"
                  onClick={() => openStopDetail(fav.stopId)}
                  className="w-full min-h-[68px] rounded-[28px] bg-[#171A21] hover:bg-[#222630] px-4 py-2.5 flex items-center justify-between gap-2 text-left"
                >
                  <div className="min-w-0 flex-1">
                    <div className="text-[15px] font-bold text-white truncate">
                      {fav.alias}
                    </div>
                    <div className="flex items-center gap-2 mt-1">
                      {top ? (
                        <>
                          <LinePlate
                            line={top.line}
                            mode={top.mode}
                            compact
                          />
                          <span className="text-xs text-white/75 truncate">
                            {top.destination}
                          </span>
                        </>
                      ) : (
                        <span className="text-xs font-mono text-white/55">
                          {fav.stopId}
                        </span>
                      )}
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <div className="text-2xl font-mono font-extrabold text-[#66C282] tabular-nums leading-none">
                      {top
                        ? top.minutes === 0
                          ? 'Ya'
                          : `${top.minutes}m`
                        : '—'}
                    </div>
                    {top?.nextMinutes !== null &&
                      top?.nextMinutes !== undefined && (
                        <div className="text-xs font-mono font-semibold text-white/60 tabular-nums mt-1">
                          +{top.nextMinutes}m
                        </div>
                      )}
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* RECENTS SCREEN */}
        {screen === 'recents' && (
          <div className="flex flex-col gap-2 pt-0.5">
            <div className="flex items-center justify-between px-2">
              <button
                type="button"
                onClick={() => onChangeScreen('favorites')}
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#1C1F26] flex items-center justify-center text-white"
                aria-label="Volver"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <span className="text-sm font-bold text-white">Recientes</span>
              <span className="w-11" />
            </div>

            {recents.map((code) => {
              const favMatch = favorites.find((f) => f.stopId === code);
              const preview = tilePreviews[code];
              const top = preview?.realTime?.[0];

              return (
                <button
                  key={code}
                  type="button"
                  onClick={() => openStopDetail(code)}
                  className="w-full min-h-[58px] rounded-full bg-[#171A21] hover:bg-[#222630] px-4 py-2 flex items-center justify-between gap-2 text-left"
                >
                  <div className="min-w-0">
                    <div className="text-[15px] font-bold text-white truncate">
                      {favMatch ? favMatch.alias : `Parada ${code}`}
                    </div>
                    <div className="text-xs font-mono text-[#7AA8E0] tabular-nums">
                      {code}
                    </div>
                  </div>
                  <span className="text-lg font-mono font-extrabold text-[#66C282] tabular-nums shrink-0">
                    {top ? (top.minutes === 0 ? 'Ya' : `${top.minutes}m`) : '→'}
                  </span>
                </button>
              );
            })}
          </div>
        )}

        {/* CHUNKY WATCH NUMERIC KEYPAD */}
        {screen === 'keypad' && (
          <div className="flex flex-col gap-2 pt-0.5">
            <div className="flex items-center justify-between gap-1.5">
              <button
                type="button"
                onClick={() => onChangeScreen('favorites')}
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#1C1F26] flex items-center justify-center text-white shrink-0"
                aria-label="Volver"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>
              <div className="flex-1 h-11 rounded-full bg-[#171A21] px-3 flex items-center justify-center font-mono text-xl font-extrabold tracking-wider tabular-nums text-white">
                {keypadValue || (
                  <span className="text-sm font-sans font-medium text-white/40">
                    Nº parada
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => setKeypadValue((v) => v.slice(0, -1))}
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#1C1F26] flex items-center justify-center text-white shrink-0"
                aria-label="Borrar"
              >
                <Delete className="w-5 h-5" />
              </button>
            </div>

            <div className="grid grid-cols-3 gap-1.5">
              {['1', '2', '3', '4', '5', '6', '7', '8', '9', '0'].map((digit) => (
                <button
                  key={digit}
                  type="button"
                  onClick={() =>
                    setKeypadValue((v) => (v.length < 6 ? v + digit : v))
                  }
                  className="min-h-[46px] rounded-2xl bg-[#1A1D25] hover:bg-[#272C38] active:scale-95 text-lg font-mono font-extrabold text-white"
                >
                  {digit}
                </button>
              ))}
              <button
                type="button"
                onClick={handleKeypadSubmit}
                disabled={!keypadValue}
                className="col-span-2 min-h-[46px] rounded-2xl bg-[#E14B56] hover:bg-[#EB5A65] disabled:opacity-40 text-base font-extrabold text-white"
              >
                Ir
              </button>
            </div>
          </div>
        )}

        {/* COMPACT, HIGH-CONTRAST STOP DETAIL */}
        {screen === 'detail' && (
          <div className="flex flex-col gap-2.5 pt-0.5">
            {/* Top Controls + Stop Code */}
            <div className="flex items-center justify-between gap-1 px-1">
              <button
                type="button"
                onClick={() => onChangeScreen('favorites')}
                className="min-h-[44px] min-w-[44px] rounded-full bg-[#1C1F26] hover:bg-[#282C36] flex items-center justify-center text-white"
                aria-label="Volver"
              >
                <ArrowLeft className="w-5 h-5" />
              </button>

              <span className="text-sm font-mono font-bold text-[#7AA8E0] tabular-nums">
                #{selectedStopId}
              </span>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={onRefreshStop}
                  className="min-h-[44px] min-w-[44px] rounded-full bg-[#1C1F26] hover:bg-[#282C36] flex items-center justify-center text-white"
                  aria-label="Actualizar"
                >
                  <RefreshCw
                    className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`}
                  />
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onToggleFavorite(
                      selectedStopId,
                      arrivals?.stop.name ?? `Parada ${selectedStopId}`,
                    )
                  }
                  className={`min-h-[44px] min-w-[44px] rounded-full flex items-center justify-center ${
                    isFav
                      ? 'bg-[#E14B56] text-white'
                      : 'bg-[#1C1F26] text-white/75'
                  }`}
                  aria-label="Favorito"
                >
                  <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                </button>
              </div>
            </div>

            {error && (
              <div className="rounded-2xl bg-[#2A171B] p-3 text-sm text-[#F59EA4] text-center">
                {error}
              </div>
            )}

            {arrivals && (
              <>
                {/* Stop Name Compact */}
                <div className="text-center px-2">
                  <h2 className="text-[15px] font-extrabold text-white leading-tight line-clamp-2">
                    {arrivals.stop.name}
                  </h2>
                </div>

                {/* HERO REAL-TIME BLOCKS (BIG & UNCLUTTERED) */}
                <div className="flex flex-col gap-2">
                  {arrivals.realTime.map((rt) => (
                    <div
                      key={`${rt.line}-${rt.destination}`}
                      className="rounded-[24px] bg-[#181C24] px-4 py-3 flex items-center justify-between gap-2"
                    >
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <LinePlate line={rt.line} mode={rt.mode} />
                          <span className="text-sm font-bold text-white truncate">
                            {rt.destination}
                          </span>
                        </div>
                        {rt.nextMinutes !== null && (
                          <div className="text-xs font-mono font-semibold text-white/60 tabular-nums mt-1.5 pl-0.5">
                            Siguiente +{rt.nextMinutes} min
                          </div>
                        )}
                      </div>

                      <div className="text-right shrink-0">
                        <span className="text-3xl font-mono font-extrabold text-[#66C282] tabular-nums leading-none">
                          {rt.minutes === 0 ? 'Ya' : rt.minutes}
                        </span>
                        {rt.minutes !== 0 && (
                          <span className="block text-[11px] font-bold text-white/60 mt-0.5">
                            min
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>

                {/* COMPACT SCHEDULED GRID (NO SCROLL BLOAT) */}
                {settings.showScheduledOnWatch &&
                  arrivals.scheduled.length > 0 && (
                    <div className="rounded-[22px] bg-[#14161C] px-3.5 py-2.5">
                      <div className="text-xs font-semibold text-white/55 mb-2 text-center">
                        Programadas
                      </div>
                      <div className="grid grid-cols-3 gap-1.5">
                        {arrivals.scheduled.slice(0, 6).map((item, idx) => (
                          <div
                            key={`${item.line}-${item.time}-${idx}`}
                            className="rounded-xl bg-[#1D212A] py-1.5 px-1 text-center"
                          >
                            <div className="text-[10px] font-bold text-[#7AA8E0]">
                              L{item.line}
                            </div>
                            <div className="text-sm font-mono font-bold text-white tabular-nums">
                              {item.time}
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
