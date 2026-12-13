export type TransitMode = 'emt' | 'interurbano' | 'metro' | 'cercanias';

export interface LineScheduleRule {
  line: string;
  destination: string;
  mode: TransitMode;
  headwayMinutes: number;
  offsetMinutes: number;
  firstDepartureHour: number;
  lastDepartureHour: number;
  isNightLine?: boolean;
}

export interface MadridStop {
  stopId: string;
  name: string;
  zone: string;
  mode: TransitMode;
  accessible: boolean;
  lines: LineScheduleRule[];
  coordinates?: {
    lat: number;
    lng: number;
  };
}

export interface FavoriteStop {
  stopId: string;
  alias: string;
  mode: TransitMode;
  pinnedToTile?: boolean;
}

export interface RealTimeArrival {
  line: string;
  destination: string;
  mode: TransitMode;
  minutes: number;
  nextMinutes: number | null;
  distanceMeters?: number | null;
  busId?: string | null;
}

export interface ScheduledDeparture {
  line: string;
  destination: string;
  time: string;
  minutesAway: number;
}

export interface StopArrivalsResponse {
  stop: MadridStop;
  source: 'emt-live' | 'schedule-engine';
  madridTime: string;
  updatedAt: string;
  realTime: RealTimeArrival[];
  scheduled: ScheduledDeparture[];
  notice?: string;
}

export type WatchShape = 'round' | 'square';

export interface WatchSettings {
  shape: WatchShape;
  ambientMode: boolean;
  autoRefreshSeconds: number;
  showScheduledOnWatch: boolean;
}
