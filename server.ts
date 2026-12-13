import dotenv from 'dotenv';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { MADRID_STOPS } from './src/data/madridStops.ts';
import type { StopArrivalsResponse, TransitMode } from './src/types/transit.ts';
import { fetchLiveEmtArrivals, hasEmtCredentials } from './src/utils/emtServer.ts';
import {
  buildFallbackStop,
  computeScheduleArrivals,
  getMadridNowParts,
  searchMadridStops,
} from './src/utils/scheduleEngine.ts';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
app.use(express.json());

app.get('/api/health', (_req, res) => {
  res.json({ ok: true });
});

app.get('/api/config/status', (_req, res) => {
  res.json({
    emtLiveConfigured: hasEmtCredentials(),
    madridTime: getMadridNowParts().formattedTime,
  });
});

app.get('/api/stops', (req, res) => {
  const q = String(req.query.q ?? '');
  const mode = String(req.query.mode ?? 'all') as TransitMode | 'all';
  res.json({ stops: searchMadridStops(q, mode) });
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
