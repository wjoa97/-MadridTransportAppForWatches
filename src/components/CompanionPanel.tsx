import {
  Accessibility,
  Check,
  ChevronRight,
  Copy,
  Edit3,
  Heart,
  Pin,
  Plus,
  RefreshCw,
  Search,
  Trash2,
} from 'lucide-react';
import { useState } from 'react';
import type {
  FavoriteStop,
  MadridStop,
  StopArrivalsResponse,
  TransitMode,
  WatchSettings,
} from '../types/transit.ts';
import { buildWatchSyncUrl } from '../utils/storage.ts';
import { LinePlate, ModeBadgeIcon } from './ModeIcon.tsx';

export type CompanionSection = 'favorites' | 'search' | 'detail' | 'sync';

interface CompanionPanelProps {
  activeSection: CompanionSection;
  onChangeSection: (section: CompanionSection) => void;
  favorites: FavoriteStop[];
  recents: string[];
  selectedStopId: string;
  arrivals: StopArrivalsResponse | null;
  tilePreviews: Record<string, StopArrivalsResponse>;
  loadingArrivals: boolean;
  arrivalsError: string | null;
  searchQuery: string;
  searchMode: TransitMode | 'all';
  searchResults: MadridStop[];
  loadingSearch: boolean;
  emtLiveConfigured: boolean;
  settings: WatchSettings;
  onSearchQueryChange: (q: string) => void;
  onSearchModeChange: (mode: TransitMode | 'all') => void;
  onSelectStop: (stopId: string) => void;
  onRefreshArrivals: () => void;
  onToggleFavorite: (stopId: string, alias?: string, mode?: TransitMode) => void;
  onRenameFavorite: (stopId: string, alias: string) => void;
  onTogglePinTile: (stopId: string) => void;
  onUpdateSettings: (patch: Partial<WatchSettings>) => void;
}

export function CompanionPanel({
  activeSection,
  onChangeSection,
  favorites,
  recents,
  selectedStopId,
  arrivals,
  tilePreviews,
  loadingArrivals,
  arrivalsError,
  searchQuery,
  searchMode,
  searchResults,
  loadingSearch,
  emtLiveConfigured,
  settings,
  onSearchQueryChange,
  onSearchModeChange,
  onSelectStop,
  onRefreshArrivals,
  onToggleFavorite,
  onRenameFavorite,
  onTogglePinTile,
  onUpdateSettings,
}: CompanionPanelProps) {
  const [editingStopId, setEditingStopId] = useState<string | null>(null);
  const [editingAlias, setEditingAlias] = useState('');
  const [editMode, setEditMode] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState(false);

  const isFav = favorites.some((f) => f.stopId === selectedStopId);

  const handleCopyWatchUrl = async () => {
    const url = buildWatchSyncUrl(favorites);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedUrl(true);
      setTimeout(() => setCopiedUrl(false), 2200);
    } catch {
      setCopiedUrl(false);
    }
  };

  const startRename = (fav: FavoriteStop) => {
    setEditingStopId(fav.stopId);
    setEditingAlias(fav.alias);
  };

  const commitRename = (stopId: string) => {
    const trimmed = editingAlias.trim();
    if (trimmed) {
      onRenameFavorite(stopId, trimmed);
    }
    setEditingStopId(null);
  };

  return (
    <div className="flex flex-col gap-6 min-w-0">
      {/* Sub-navigation Segmented Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-white/10">
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#14161C] border border-white/10 overflow-x-auto">
          {(
            [
              { id: 'favorites', label: 'Favoritos' },
              { id: 'detail', label: 'Tiempos parada' },
              { id: 'search', label: 'Buscar parada' },
              { id: 'sync', label: 'Enviar al reloj' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => onChangeSection(tab.id)}
              className={`min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                activeSection === tab.id
                  ? 'bg-[#E14B56] text-white'
                  : 'text-white/65 hover:text-white'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="text-xs text-white/55 tabular-nums">
          {emtLiveConfigured
            ? 'Fuente: EMT Madrid en vivo'
            : 'Fuente: Horario Madrid'}
          <span aria-hidden="true" className="mx-1.5">
            ·
          </span>
          <span>{favorites.length} guardadas</span>
        </div>
      </div>

      {/* SECTION: FAVORITES */}
      {activeSection === 'favorites' && (
        <div className="flex flex-col gap-5">
          {/* Recents Strip */}
          {recents.length > 0 && (
            <div className="rounded-2xl bg-[#14161C] border border-white/10 p-4 flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-white">
                  Recientes ({recents.length})
                </span>
                <span className="text-xs text-white/50">
                  Acceso directo al reloj
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                {recents.map((code) => {
                  const fav = favorites.find((f) => f.stopId === code);
                  return (
                    <button
                      key={code}
                      type="button"
                      onClick={() => {
                        onSelectStop(code);
                        onChangeSection('detail');
                      }}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#1D2029] hover:bg-[#262A36] text-xs font-medium text-white inline-flex items-center gap-2 whitespace-nowrap shrink-0 transition-colors"
                    >
                      <span className="font-mono text-[#7AA8E0] tabular-nums">
                        {code}
                      </span>
                      {fav && (
                        <span className="text-white/75 truncate max-w-[140px]">
                          {fav.alias}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Favorites Card List */}
          <div className="rounded-2xl bg-[#14161C] border border-white/10 overflow-hidden">
            <div className="px-5 py-4 flex items-center justify-between border-b border-white/10">
              <div className="flex items-center gap-2.5">
                <Heart className="w-4 h-4 text-[#E14B56] fill-current" />
                <h2 className="text-base font-bold text-white">Favoritos</h2>
              </div>
              <button
                type="button"
                onClick={() => setEditMode((v) => !v)}
                className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-semibold text-[#F06B74] hover:bg-[#E14B56]/10 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{editMode ? 'Listo' : 'Editar'}</span>
              </button>
            </div>

            <div className="divide-y divide-white/8">
              {favorites.map((fav) => {
                const preview = tilePreviews[fav.stopId];
                const top = preview?.realTime?.[0];

                return (
                  <div
                    key={fav.stopId}
                    className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.03] transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => {
                        if (editingStopId === fav.stopId) return;
                        onSelectStop(fav.stopId);
                        onChangeSection('detail');
                      }}
                      className="flex-1 min-w-0 flex items-center gap-3.5 text-left"
                    >
                      <ModeBadgeIcon mode={fav.mode} />
                      <div className="min-w-0 flex-1">
                        {editingStopId === fav.stopId ? (
                          <div
                            className="flex items-center gap-2"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <input
                              type="text"
                              value={editingAlias}
                              onChange={(e) => setEditingAlias(e.target.value)}
                              onKeyDown={(e) => {
                                if (e.key === 'Enter') commitRename(fav.stopId);
                              }}
                              className="w-full max-w-xs h-9 px-3 rounded-lg bg-[#0B0C0E] border border-white/20 text-sm text-white focus:outline-none focus:border-[#E14B56]"
                              autoFocus
                            />
                            <button
                              type="button"
                              onClick={() => commitRename(fav.stopId)}
                              className="min-h-[36px] px-3 rounded-lg bg-[#E14B56] text-xs font-semibold text-white whitespace-nowrap"
                            >
                              Guardar
                            </button>
                          </div>
                        ) : (
                          <>
                            <div className="text-sm font-semibold text-white truncate">
                              {fav.alias}
                            </div>
                            <div className="flex items-center gap-2 text-xs text-white/55 mt-0.5 tabular-nums">
                              <span className="font-mono text-[#7AA8E0]">
                                {fav.stopId}
                              </span>
                              {fav.pinnedToTile && (
                                <>
                                  <span aria-hidden="true">·</span>
                                  <span className="text-[#E14B56]">
                                    En Tarjeta reloj
                                  </span>
                                </>
                              )}
                            </div>
                          </>
                        )}
                      </div>
                    </button>

                    <div className="flex items-center gap-2 shrink-0">
                      {!editMode ? (
                        <button
                          type="button"
                          onClick={() => {
                            onSelectStop(fav.stopId);
                            onChangeSection('detail');
                          }}
                          className="min-h-[40px] pl-3 pr-2 py-1.5 rounded-lg hover:bg-white/5 flex items-center gap-2.5 text-right"
                        >
                          {top && (
                            <div className="flex items-center gap-2">
                              <LinePlate
                                line={top.line}
                                mode={top.mode}
                                compact
                              />
                              <span className="text-sm font-mono font-bold text-white tabular-nums">
                                {top.minutes === 0 ? 'Ya' : `${top.minutes} min`}
                              </span>
                            </div>
                          )}
                          <ChevronRight className="w-4 h-4 text-white/40" />
                        </button>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => onTogglePinTile(fav.stopId)}
                            title="Fijar en la Tarjeta rápida del reloj"
                            className={`min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center transition-colors ${
                              fav.pinnedToTile
                                ? 'bg-[#E14B56]/20 text-[#F06B74]'
                                : 'bg-white/5 text-white/50 hover:text-white'
                            }`}
                            aria-label="Fijar en tarjeta rápida"
                          >
                            <Pin className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => startRename(fav)}
                            title="Renombrar parada"
                            className="min-h-[40px] min-w-[40px] rounded-lg bg-white/5 text-white/70 hover:text-white flex items-center justify-center"
                            aria-label="Renombrar parada"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onToggleFavorite(fav.stopId)}
                            title="Eliminar favorito"
                            className="min-h-[40px] min-w-[40px] rounded-lg bg-white/5 text-white/60 hover:text-[#F06B74] flex items-center justify-center"
                            aria-label="Eliminar favorito"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onChangeSection('search')}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#191C24] hover:bg-[#222631] border border-white/10 text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors"
            >
              <Search className="w-4 h-4" />
              <span>Buscar parada</span>
            </button>
            <button
              type="button"
              onClick={() => onChangeSection('sync')}
              className="min-h-[48px] px-5 py-3 rounded-xl bg-[#E14B56] hover:bg-[#EB5A65] text-sm font-semibold text-white flex items-center justify-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Abrir en mi Wear OS</span>
            </button>
          </div>
        </div>
      )}

      {/* SECTION: STOP DETAIL (TIEMPO REAL + LLEGADAS PROGRAMADAS) */}
      {activeSection === 'detail' && (
        <div className="flex flex-col gap-5">
          {arrivalsError && (
            <div className="rounded-2xl bg-[#2A171B] border border-[#E14B56]/30 p-4 text-sm text-[#F59EA4]">
              {arrivalsError}
            </div>
          )}

          {arrivals && (
            <>
              {/* Stop Summary Card */}
              <div className="rounded-2xl bg-[#1A2029] border border-white/10 p-5 flex items-start justify-between gap-4">
                <div className="flex items-start gap-3.5 min-w-0">
                  <ModeBadgeIcon mode={arrivals.stop.mode} />
                  <div className="min-w-0">
                    <h2 className="text-lg font-bold text-white leading-snug">
                      {arrivals.stop.name}
                    </h2>
                    <div className="flex flex-wrap items-center gap-2 text-xs text-white/65 mt-1 tabular-nums">
                      <span className="font-mono text-[#7AA8E0] font-semibold">
                        Parada {arrivals.stop.stopId}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{arrivals.stop.zone}</span>
                      {arrivals.stop.accessible && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <Accessibility className="w-3.5 h-3.5" />
                            Accesible
                          </span>
                        </>
                      )}
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 mt-3">
                      {arrivals.stop.lines.map((line) => (
                        <LinePlate
                          key={`${line.line}-${line.destination}`}
                          line={line.line}
                          mode={line.mode}
                        />
                      ))}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={onRefreshArrivals}
                    className="min-h-[44px] min-w-[44px] rounded-xl bg-white/8 hover:bg-white/14 text-white flex items-center justify-center transition-colors"
                    aria-label="Actualizar tiempos"
                  >
                    <RefreshCw
                      className={`w-4 h-4 ${loadingArrivals ? 'animate-spin' : ''}`}
                    />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onToggleFavorite(
                        arrivals.stop.stopId,
                        arrivals.stop.name,
                        arrivals.stop.mode,
                      )
                    }
                    className={`min-h-[44px] min-w-[44px] rounded-xl flex items-center justify-center transition-colors ${
                      isFav
                        ? 'bg-[#E14B56] text-white'
                        : 'bg-white/8 hover:bg-white/14 text-white/80'
                    }`}
                    aria-label={isFav ? 'Quitar de favoritos' : 'Añadir a favoritos'}
                  >
                    <Heart className={`w-4 h-4 ${isFav ? 'fill-current' : ''}`} />
                  </button>
                </div>
              </div>

              {/* Tiempo Real */}
              <div className="rounded-2xl bg-[#14161C] border border-white/10 overflow-hidden">
                <div className="bg-[#313D4E] px-5 py-2.5 flex items-center justify-between">
                  <span className="text-sm font-semibold text-white">
                    Tiempo Real
                  </span>
                  <span className="text-xs font-mono text-white/75 tabular-nums">
                    Madrid {arrivals.madridTime}
                  </span>
                </div>
                <div className="divide-y divide-white/8">
                  {arrivals.realTime.map((rt) => (
                    <div
                      key={`${rt.line}-${rt.destination}`}
                      className="px-5 py-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <LinePlate line={rt.line} mode={rt.mode} />
                        <div className="min-w-0">
                          <div className="text-sm font-semibold text-white truncate">
                            {rt.destination}
                          </div>
                          {rt.distanceMeters ? (
                            <div className="text-xs text-white/50 tabular-nums mt-0.5">
                              A {rt.distanceMeters} m de la parada
                            </div>
                          ) : null}
                        </div>
                      </div>

                      <div className="flex items-baseline gap-4 shrink-0">
                        <span className="text-xl font-mono font-bold text-white tabular-nums">
                          {rt.minutes === 0 ? 'En parada' : `${rt.minutes} min`}
                        </span>
                        {rt.nextMinutes !== null && (
                          <span className="text-sm font-mono font-medium text-white/60 tabular-nums">
                            +{rt.nextMinutes} min
                          </span>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Llegadas programadas */}
              <div className="rounded-2xl bg-[#14161C] border border-white/10 overflow-hidden">
                <div className="bg-[#2B3340] px-5 py-2.5">
                  <span className="text-sm font-semibold text-white">
                    Llegadas programadas
                  </span>
                </div>
                <div className="divide-y divide-white/8">
                  {arrivals.scheduled.map((item, idx) => (
                    <div
                      key={`${item.line}-${item.time}-${idx}`}
                      className="px-5 py-3 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <LinePlate
                          line={item.line}
                          mode={arrivals.stop.mode}
                        />
                        <span className="text-sm text-white/85 truncate">
                          {item.destination}
                        </span>
                      </div>
                      <span className="text-sm font-mono font-semibold text-white tabular-nums shrink-0">
                        {item.time}
                      </span>
                    </div>
                  ))}
                </div>
              </div>

              {arrivals.notice && (
                <p className="text-xs text-white/45">{arrivals.notice}</p>
              )}
            </>
          )}
        </div>
      )}

      {/* SECTION: SEARCH STOPS */}
      {activeSection === 'search' && (
        <div className="flex flex-col gap-5">
          <div className="flex flex-col gap-3">
            <div className="relative">
              <Search className="w-4 h-4 text-white/45 absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => onSearchQueryChange(e.target.value)}
                placeholder="Buscar código de parada (ej. 3355), calle o línea (143, 54, L1)..."
                className="w-full h-12 pl-11 pr-4 rounded-xl bg-[#14161C] border border-white/15 text-sm text-white placeholder:text-white/40 focus:outline-none focus:border-[#E14B56]"
              />
            </div>

            {/* Interactive Mode Filter Tabs */}
            <div className="flex flex-wrap items-center gap-1.5">
              {(
                [
                  { id: 'all', label: 'Todos' },
                  { id: 'emt', label: 'EMT' },
                  { id: 'interurbano', label: 'Interurbanos' },
                  { id: 'metro', label: 'Metro' },
                  { id: 'cercanias', label: 'Cercanías' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => onSearchModeChange(tab.id)}
                  className={`min-h-[38px] px-3.5 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap shrink-0 transition-colors ${
                    searchMode === tab.id
                      ? 'bg-[#E14B56] text-white'
                      : 'bg-[#14161C] border border-white/10 text-white/70 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="rounded-2xl bg-[#14161C] border border-white/10 overflow-hidden">
            {loadingSearch ? (
              <div className="p-6 text-sm text-white/60">
                Buscando paradas de Madrid...
              </div>
            ) : searchResults.length === 0 ? (
              <div className="p-6 text-sm text-white/60">
                No se encontraron paradas con ese criterio. Prueba con un número
                de parada como 3355, 2516 o 4594.
              </div>
            ) : (
              <div className="divide-y divide-white/8">
                {searchResults.map((stop) => {
                  const saved = favorites.some((f) => f.stopId === stop.stopId);
                  return (
                    <div
                      key={stop.stopId}
                      className="px-5 py-3.5 flex items-center justify-between gap-4 hover:bg-white/[0.03]"
                    >
                      <button
                        type="button"
                        onClick={() => {
                          onSelectStop(stop.stopId);
                          onChangeSection('detail');
                        }}
                        className="flex-1 min-w-0 flex items-center gap-3.5 text-left"
                      >
                        <ModeBadgeIcon mode={stop.mode} />
                        <div className="min-w-0 flex-1">
                          <div className="text-sm font-semibold text-white truncate">
                            {stop.name}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-white/55 mt-0.5 tabular-nums">
                            <span className="font-mono text-[#7AA8E0]">
                              {stop.stopId}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="truncate">{stop.zone}</span>
                          </div>
                        </div>
                      </button>

                      <div className="flex items-center gap-2 shrink-0">
                        <div className="hidden sm:flex items-center gap-1">
                          {stop.lines.slice(0, 3).map((l) => (
                            <LinePlate
                              key={`${l.line}-${l.destination}`}
                              line={l.line}
                              mode={l.mode}
                              compact
                            />
                          ))}
                        </div>
                        <button
                          type="button"
                          onClick={() =>
                            onToggleFavorite(stop.stopId, stop.name, stop.mode)
                          }
                          className={`min-h-[40px] min-w-[40px] rounded-lg flex items-center justify-center transition-colors ${
                            saved
                              ? 'bg-[#E14B56]/20 text-[#F06B74]'
                              : 'bg-white/5 text-white/55 hover:text-white'
                          }`}
                          aria-label={
                            saved ? 'Quitar de favoritos' : 'Añadir a favoritos'
                          }
                        >
                          <Heart
                            className={`w-4 h-4 ${saved ? 'fill-current' : ''}`}
                          />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {/* SECTION: SYNC & WEAR OS WATCH SETTINGS */}
      {activeSection === 'sync' && (
        <div className="flex flex-col gap-5">
          <div className="rounded-2xl bg-[#14161C] border border-white/10 p-5 flex flex-col gap-4">
            <h2 className="text-base font-bold text-white">
              Abrir directamente en tu reloj Wear OS
            </h2>
            <p className="text-sm text-white/70 leading-relaxed">
              Abre este enlace en el navegador de tu reloj (Samsung Internet o
              Wear Browser) para iniciar la vista exclusiva de muñeca con tus{' '}
              {favorites.length} paradas favoritas sincronizadas.
            </p>

            <div className="flex flex-col sm:flex-row gap-2.5">
              <button
                type="button"
                onClick={handleCopyWatchUrl}
                className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#E14B56] hover:bg-[#EB5A65] text-sm font-semibold text-white inline-flex items-center justify-center gap-2 transition-colors"
              >
                {copiedUrl ? (
                  <>
                    <Check className="w-4 h-4" />
                    <span>Enlace copiado</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-4 h-4" />
                    <span>Copiar enlace para Wear OS</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="rounded-2xl bg-[#14161C] border border-white/10 p-5 flex flex-col gap-4">
            <h3 className="text-sm font-bold text-white">
              Preferencias de visualización del reloj
            </h3>

            <label className="flex items-center justify-between gap-4 cursor-pointer min-h-[44px]">
              <span className="text-sm text-white/85">
                Mostrar llegadas programadas en el reloj
              </span>
              <input
                type="checkbox"
                checked={settings.showScheduledOnWatch}
                onChange={(e) =>
                  onUpdateSettings({ showScheduledOnWatch: e.target.checked })
                }
                className="w-5 h-5 accent-[#E14B56] rounded"
              />
            </label>

            <div className="flex items-center justify-between gap-4 min-h-[44px]">
              <span className="text-sm text-white/85">
                Refresco automático de tiempos
              </span>
              <select
                value={settings.autoRefreshSeconds}
                onChange={(e) =>
                  onUpdateSettings({
                    autoRefreshSeconds: Number(e.target.value),
                  })
                }
                className="h-10 px-3 rounded-lg bg-[#0B0C0E] border border-white/15 text-sm text-white tabular-nums"
              >
                <option value={15}>Cada 15 s</option>
                <option value={30}>Cada 30 s</option>
                <option value={60}>Cada 60 s</option>
              </select>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
