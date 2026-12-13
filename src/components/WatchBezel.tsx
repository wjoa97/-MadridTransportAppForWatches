import { Circle, Maximize2, Moon, Square } from 'lucide-react';
import type { ReactNode } from 'react';
import type { WatchSettings } from '../types/transit.ts';
import type { WatchScreen } from './WatchInterface.tsx';

interface WatchBezelProps {
  settings: WatchSettings;
  onUpdateSettings: (patch: Partial<WatchSettings>) => void;
  onOpenFullscreen: () => void;
  onCrownHome: () => void;
  onSideTile: () => void;
  screen: WatchScreen;
  children: ReactNode;
}

export function WatchBezel({
  settings,
  onUpdateSettings,
  onOpenFullscreen,
  onCrownHome,
  onSideTile,
  screen,
  children,
}: WatchBezelProps) {
  const isRound = settings.shape === 'round';

  return (
    <div className="flex flex-col items-center gap-5">
      {/* Watch Hardware Frame */}
      <div className="relative flex items-center justify-center">
        {/* Top Lug */}
        <div
          className="hidden sm:block absolute -top-5 w-28 h-7 rounded-t-2xl bg-[#1A1C22] border-x border-t border-white/10"
          aria-hidden="true"
        />
        {/* Bottom Lug */}
        <div
          className="hidden sm:block absolute -bottom-5 w-28 h-7 rounded-b-2xl bg-[#1A1C22] border-x border-b border-white/10"
          aria-hidden="true"
        />

        {/* Physical Crown (Home / Favorites) */}
        <button
          type="button"
          onClick={onCrownHome}
          title="Botón corona: Volver a Favoritos"
          aria-label="Corona del reloj: volver a favoritos"
          className="absolute -right-3.5 top-1/2 -translate-y-12 w-3.5 h-11 rounded-r-md bg-gradient-to-b from-[#3A3F4B] to-[#23262E] border border-white/15 hover:from-[#4C5363] active:translate-x-[-1px] transition-all z-20"
        />

        {/* Physical Side Button (Quick Tile) */}
        <button
          type="button"
          onClick={onSideTile}
          title="Botón lateral: Tarjeta rápida"
          aria-label="Botón lateral del reloj: abrir tarjeta rápida"
          className="absolute -right-2.5 top-1/2 translate-y-6 w-2.5 h-8 rounded-r-md bg-[#2A2E38] border border-white/15 hover:bg-[#3A404E] active:translate-x-[-1px] transition-all z-20"
        />

        {/* Watch Outer Case */}
        <div
          className={`relative p-[14px] bg-gradient-to-br from-[#2B303B] via-[#171920] to-[#0E1014] border border-white/15 shadow-[0_24px_60px_rgba(0,0,0,0.75)] transition-all duration-300 ${
            isRound
              ? 'w-[356px] h-[356px] sm:w-[408px] sm:h-[408px] rounded-full'
              : 'w-[348px] h-[396px] sm:w-[388px] sm:h-[432px] rounded-[68px]'
          }`}
        >
          {/* Inner AMOLED Bezel Ring */}
          <div
            className={`w-full h-full bg-black overflow-hidden border border-white/10 ${
              isRound ? 'rounded-full' : 'rounded-[50px]'
            }`}
          >
            {children}
          </div>
        </div>
      </div>

      {/* Hardware Controls Strip (Below Bezel, single-line controls) */}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <div className="inline-flex items-center p-1 rounded-xl bg-[#16181E] border border-white/10">
          <button
            type="button"
            onClick={() => onUpdateSettings({ shape: 'round' })}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              isRound
                ? 'bg-[#262A34] text-white'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Circle className="w-3.5 h-3.5" />
            <span>Esfera redonda</span>
          </button>
          <button
            type="button"
            onClick={() => onUpdateSettings({ shape: 'square' })}
            className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
              !isRound
                ? 'bg-[#262A34] text-white'
                : 'text-white/60 hover:text-white'
            }`}
          >
            <Square className="w-3.5 h-3.5" />
            <span>Cuadrada</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() =>
            onUpdateSettings({ ambientMode: !settings.ambientMode })
          }
          className={`min-h-[40px] px-3.5 py-2 rounded-xl border text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors ${
            settings.ambientMode
              ? 'bg-[#E14B56]/15 border-[#E14B56]/50 text-[#F38C94]'
              : 'bg-[#16181E] border-white/10 text-white/75 hover:text-white'
          }`}
        >
          <Moon className="w-3.5 h-3.5" />
          <span>Modo ambiente</span>
        </button>

        <button
          type="button"
          onClick={onOpenFullscreen}
          className="min-h-[40px] px-3.5 py-2 rounded-xl bg-[#16181E] border border-white/10 text-xs font-medium text-white/80 hover:text-white inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
        >
          <Maximize2 className="w-3.5 h-3.5" />
          <span>Pantalla completa</span>
        </button>
      </div>

      <p className="text-xs text-white/50 text-center max-w-xs">
        {screen === 'favorites'
          ? 'Toca una parada o pulsa el botón lateral derecho del reloj para abrir la Tarjeta rápida.'
          : 'Pulsa la corona superior derecha del reloj para volver a Favoritos.'}
      </p>
    </div>
  );
}
