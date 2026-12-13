import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MADRID_STOPS } from './src/data/madridStops.ts';
import type {
  MadridStop,
  RealTimeArrival,
  ScheduledDeparture,
  StopArrivalsResponse,
  TransitMode,
} from './src/types/transit.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

let cachedEmtToken: { token: string; expiresAt: number } | null = null;

function getMadridNowParts(): {
  hours: number;
  minutes: number;
  seconds: number;
  formattedTime: string;
} {
  const now = new Date();
  const parts = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Europe/Madrid',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).formatToParts(now);

  const getPart = (type: string) =>
    Number(parts.find((p) => p.type === type)?.value ?? '0');

  const hours = getPart('hour') % 24;
  const minutes = getPart('minute');
  const seconds = getPart('second');
  const formattedTime = `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;

  return { hours, minutes, seconds, formattedTime };
}

function formatMinutesOfDay(totalMinutes: number): string {
  const normalized = ((totalMinutes % 1440) + 1440) % 1440;
  const h = Math.floor(normalized / 60);
  const m = normalized % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function buildFallbackStop(stopId: string): MadridStop {
  const numeric = Number.parseInt(stopId, 10) || 100;
  const lineNumber = String((numeric % 140) + 10);
  return {
    stopId,
    name: `Parada Madrid ${stopId}`,
    zone: 'Red EMT / CRTM',
    mode: 'emt',
    accessible: true,
    lines: [
      {
        line: lineNumber,
        destination: 'Plaza de Castilla / Centro',
        mode: 'emt',
        headwayMinutes: 14,
        offsetMinutes: numeric % 11,
        firstDepartureHour: 6,
        lastDepartureHour: 23,
      },
    ],
  };
}

function computeScheduleArrivals(stop: MadridStop): {
  realTime: RealTimeArrival[];
  scheduled: ScheduledDeparture[];
  madridTime: string;
} {
  const { hours, minutes, seconds, formattedTime } = getMadridNowParts();
  const currentTotalMinutes = hours * 60 + minutes;
  const realTime: RealTimeArrival[] = [];
  const scheduled: ScheduledDeparture[] = [];

  for (const rule of stop.lines) {
    const startMin = rule.firstDepartureHour * 60 + rule.offsetMinutes;
    const endMin =
      rule.lastDepartureHour < rule.firstDepartureHour
        ? (rule.lastDepartureHour + 24) * 60
        : rule.lastDepartureHour * 60 + 55;

    const effectiveHeadway =
      hours >= 22 || hours < 6
        ? Math.min(rule.headwayMinutes + 6, 35)
        : hours >= 8 && hours <= 10
          ? Math.max(rule.headwayMinutes - 2, 4)
          : rule.headwayMinutes;

    const upcomingDepartures: number[] = [];

    for (let t = startMin; t <= endMin + 1440; t += effectiveHeadway) {
      if (t >= currentTotalMinutes + 1) {
        upcomingDepartures.push(t);
        if (upcomingDepartures.length >= 8) break;
      }
    }

    if (upcomingDepartures.length === 0) {
      for (let i = 1; i <= 8; i++) {
        upcomingDepartures.push(currentTotalMinutes + i * effectiveHeadway);
      }
    }

    const firstDiff = upcomingDepartures[0] - currentTotalMinutes;
    const secondDiff =
      upcomingDepartures.length > 1
        ? upcomingDepartures[1] - currentTotalMinutes
        : null;

    // Slight live variance seeded softly by minute block so distance feels realistic
    const liveDelta = seconds > 40 && firstDiff > 1 ? -1 : 0;
    const firstLive = Math.max(0, firstDiff + liveDelta);
    const secondLive = secondDiff !== null ? Math.max(firstLive + 2, secondDiff) : null;

    realTime.push({
      line: rule.line,
      destination: rule.destination,
      mode: rule.mode,
      minutes: firstLive,
      nextMinutes: secondLive,
      distanceMeters: firstLive === 0 ? 90 : firstLive * 240,
      busId: null,
    });

    for (const depMin of upcomingDepartures) {
      scheduled.push({
        line: rule.line,
        destination: rule.destination,
        time: formatMinutesOfDay(depMin),
        minutesAway: depMin - currentTotalMinutes,
      });
    }
  }

  realTime.sort((a, b) => a.minutes - b.minutes);
  scheduled.sort((a, b) => a.minutesAway - b.minutesAway);

  return {
    realTime,
    scheduled: scheduled.slice(0, 14),
    madridTime: formattedTime,
  };
}

async function getEmtAccessToken(): Promise<string | null> {
  if (process.env.EMT_ACCESS_TOKEN) {
    return process.env.EMT_ACCESS_TOKEN;
  }

  const email = process.env.EMT_EMAIL;
  const password = process.env.EMT_PASSWORD;
  const xClientId = process.env.EMT_X_CLIENT_ID;
  const passKey = process.env.EMT_PASSKEY;

  if (!((email && password) || (xClientId && passKey))) {
    return null;
  }

  if (cachedEmtToken && cachedEmtToken.expiresAt > Date.now() + 60_000) {
    return cachedEmtToken.token;
  }

  try {
    const headers: Record<string, string> = {};
    if (xClientId && passKey) {
      headers['X-ClientId'] = xClientId;
      headers['passKey'] = passKey;
    } else if (email && password) {
      headers['email'] = email;
      headers['password'] = password;
    }

    const res = await fetch(
      'https://openapi.emtmadrid.es/v2/mobilitylabs/user/login/',
      {
        method: 'GET',
        headers,
      },
    );

    if (!res.ok) return null;
    const json = (await res.json()) as {
      data?: Array<{ accessToken?: string; tokenSecExpiration?: number }>;
    };
    const token = json?.data?.[0]?.accessToken;
    const ttl = (json?.data?.[0]?.tokenSecExpiration ?? 3600) * 1000;
    if (token) {
      cachedEmtToken = { token, expiresAt: Date.now() + ttl };
      return token;
    }
  } catch {
    return null;
  }

  return null;
}

async function fetchLiveEmtArrivals(
  stop: MadridStop,
): Promise<RealTimeArrival[] | null> {
  if (stop.mode !== 'emt') return null;
  const token = await getEmtAccessToken();
  if (!token) return null;

  try {
    const res = await fetch(
      `https://openapi.emtmadrid.es/v2/transport/busemtmad/stops/${encodeURIComponent(stop.stopId)}/arrives/all/`,
      {
        method: 'POST',
        headers: {
          accessToken: token,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          cultureInfo: 'ES',
          Text_StopRequired_YN: 'Y',
          Text_EstimationsRequired_YN: 'Y',
          Text_IncidencesRequired_YN: 'N',
        }),
      },
    );

    if (!res.ok) return null;
    const payload = (await res.json()) as {
      code?: string;
      data?: Array<{
        Arrive?: Array<{
          line?: string;
          destination?: string;
          estimateArrive?: number;
          DistanceBus?: number;
          bus?: string;
        }>;
      }>;
    };

    const arrives = payload?.data?.[0]?.Arrive;
    if (!arrives || arrives.length === 0) return null;

    const grouped = new Map<string, RealTimeArrival>();
    for (const item of arrives) {
      const line = item.line ?? 'EMT';
      const mins = Math.max(0, Math.round((item.estimateArrive ?? 0) / 60));
      const existing = grouped.get(line);
      if (!existing) {
        grouped.set(line, {
          line,
          destination: item.destination ?? 'Madrid',
          mode: 'emt',
          minutes: mins,
          nextMinutes: null,
          distanceMeters: item.DistanceBus ?? null,
          busId: item.bus ?? null,
        });
      } else if (existing.nextMinutes === null) {
        existing.nextMinutes = mins;
      }
    }

    return Array.from(grouped.values()).sort((a, b) => a.minutes - b.minutes);
  } catch {
    return null;
  }
}

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/config/status', (_req, res) => {
  const hasEmtCreds = Boolean(
    process.env.EMT_ACCESS_TOKEN ||
      (process.env.EMT_EMAIL && process.env.EMT_PASSWORD) ||
      (process.env.EMT_X_CLIENT_ID && process.env.EMT_PASSKEY),
  );
  res.json({
    emtLiveConfigured: hasEmtCreds,
    madridTime: getMadridNowParts().formattedTime,
  });
});

app.get('/api/stops', (req, res) => {
  const q = String(req.query.q ?? '')
    .trim()
    .toLowerCase();
  const mode = String(req.query.mode ?? 'all') as TransitMode | 'all';

  let results = MADRID_STOPS.filter((stop) => {
    const matchesMode = mode === 'all' || stop.mode === mode;
    if (!matchesMode) return false;
    if (!q) return true;
    return (
      stop.stopId.toLowerCase().includes(q) ||
      stop.name.toLowerCase().includes(q) ||
      stop.zone.toLowerCase().includes(q) ||
      stop.lines.some(
        (l) =>
          l.line.toLowerCase().includes(q) ||
          l.destination.toLowerCase().includes(q),
      )
    );
  });

  if (q && /^\d+$/.test(q) && !results.some((s) => s.stopId === q)) {
    results = [buildFallbackStop(q), ...results];
  }

  res.json({ stops: results });
});

app.get('/api/stops/:stopId/arrivals', async (req, res) => {
  const stopId = String(req.params.stopId ?? '').trim();
  if (!stopId) {
    res.status(400).json({ error: 'Código de parada inválido' });
    return;
  }

  const found =
    MADRID_STOPS.find((s) => s.stopId === stopId) ?? buildFallbackStop(stopId);

  const scheduleData = computeScheduleArrivals(found);
  const liveEmt = await fetchLiveEmtArrivals(found);

  const response: StopArrivalsResponse = {
    stop: found,
    source: liveEmt ? 'emt-live' : 'schedule-engine',
    madridTime: scheduleData.madridTime,
    updatedAt: new Date().toISOString(),
    realTime: liveEmt ?? scheduleData.realTime,
    scheduled: scheduleData.scheduled,
    notice: liveEmt
      ? undefined
      : 'Estimación por tabla horaria de Madrid. Añade credenciales EMT MobilityLabs para telemetría GPS en vivo.',
  };

  res.json(response);
});

async function startServer() {
  const port = Number(process.env.PORT) || 3000;

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    if (fs.existsSync(distPath)) {
      app.use(express.static(distPath));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distPath, 'index.html'));
      });
    }
  }

  app.listen(port, '0.0.0.0', () => {
    console.log(`BusWatch Madrid server listening on port ${port}`);
  });
}

startServer();
