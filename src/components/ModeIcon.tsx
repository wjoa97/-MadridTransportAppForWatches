import { Bus, TrainFront, TramFront } from 'lucide-react';
import type { TransitMode } from '../types/transit.ts';

export function getModeAccent(mode: TransitMode): {
  bg: string;
  text: string;
  label: string;
} {
  switch (mode) {
    case 'interurbano':
      return {
        bg: 'bg-[#469A60]',
        text: 'text-[#66C282]',
        label: 'Interurbanos',
      };
    case 'metro':
      return {
        bg: 'bg-[#3D8EB9]',
        text: 'text-[#65B3DB]',
        label: 'Metro',
      };
    case 'cercanias':
      return {
        bg: 'bg-[#8D55A4]',
        text: 'text-[#B87ED1]',
        label: 'Cercanías',
      };
    case 'emt':
    default:
      return {
        bg: 'bg-[#5A8AC6]',
        text: 'text-[#7AA8E0]',
        label: 'EMT',
      };
  }
}

export function ModeBadgeIcon({
  mode,
  size = 'md',
}: {
  mode: TransitMode;
  size?: 'sm' | 'md';
}) {
  const { bg } = getModeAccent(mode);
  const boxClass =
    size === 'sm'
      ? 'w-8 h-8 rounded-xl'
      : 'w-10 h-10 rounded-xl';
  const iconClass = size === 'sm' ? 'w-4 h-4 text-white' : 'w-5 h-5 text-white';

  return (
    <span
      className={`${boxClass} ${bg} inline-flex items-center justify-center shrink-0`}
      aria-hidden="true"
    >
      {mode === 'metro' ? (
        <TramFront className={iconClass} />
      ) : mode === 'cercanias' ? (
        <TrainFront className={iconClass} />
      ) : (
        <Bus className={iconClass} />
      )}
    </span>
  );
}

export function LinePlate({
  line,
  mode,
  compact = false,
}: {
  line: string;
  mode: TransitMode;
  compact?: boolean;
}) {
  const { bg } = getModeAccent(mode);
  return (
    <span
      className={`${bg} text-white font-bold tabular-nums inline-flex items-center justify-center shrink-0 rounded-md ${
        compact
          ? 'min-w-[2.25rem] px-1.5 py-0.5 text-xs'
          : 'min-w-[2.75rem] px-2 py-0.5 text-sm'
      }`}
    >
      {line}
    </span>
  );
}
