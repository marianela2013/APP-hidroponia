import 'dotenv/config';
import http from 'node:http';
import express from 'express';
import cors from 'cors';
import { Server } from 'socket.io';
import { z } from 'zod';
import { query } from './db.js';

const PORT = Number(process.env.PORT || 3000);
const APP_TOKEN = process.env.APP_TOKEN || 'dev-token';
const METRICS = ['temperature', 'humidity', 'water_temp', 'ph', 'ec', 'tds', 'water_level', 'light'];

const app = express();
app.use(cors());
app.use(express.json({ limit: '32kb' }));

const server = http.createServer(app);
const io = new Server(server, { cors: { origin: '*' } });

// ---------- Autenticación ----------
// La app usa un token compartido (v1). El ESP32 usa la clave propia del dispositivo.
function requireApp(req, res, next) {
  const token = (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (token !== APP_TOKEN) return res.status(401).json({ error: 'No autorizado' });
  next();
}

async function requireDevice(req, res, next) {
  const { rows } = await query('SELECT * FROM devices WHERE id = $1', [req.params.id]);
  const device = rows[0];
  if (!device || req.headers['x-device-key'] !== device.device_key) {
    return res.status(401).json({ error: 'Dispositivo no autorizado' });
  }
  req.device = device;
  next();
}

const publicDevice = (d) => ({
  id: d.id,
  name: d.name,
  pumpOn: d.pump_on,
  pumpMode: d.pump_mode,
  lastSeenAt: d.last_seen_at,
});

// ---------- Endpoints del ESP32 ----------
const num = z.number().finite().nullable().optional();
const ReadingSchema = z.object({
  temperature: num, humidity: num, water_temp: num, ph: num,
  ec: num, tds: num, water_level: num, light: num,
  pump_state: z.boolean().optional(),
});

// El ESP32 envía lecturas y en la respuesta recibe el estado deseado de la bomba.
app.post('/api/devices/:id/readings', requireDevice, async (req, res) => {
  const parsed = ReadingSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error: parsed.error.issues });
  const r = parsed.data;

  const { rows } = await query(
    `INSERT INTO readings (device_id, temperature, humidity, water_temp, ph, ec, tds, water_level, light, pump_state)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10) RETURNING *`,
    [req.device.id, r.temperature ?? null, r.humidity ?? null, r.water_temp ?? null, r.ph ?? null,
     r.ec ?? null, r.tds ?? null, r.water_level ?? null, r.light ?? null, r.pump_state ?? null],
  );
  await query('UPDATE devices SET last_seen_at = now() WHERE id = $1', [req.device.id]);

  io.to(req.device.id).emit('reading', rows[0]); // tiempo real a la app
  res.json({ pump: req.device.pump_on });
});

// ---------- Endpoints de la app ----------
app.get('/api/devices', requireApp, async (_req, res) => {
  const { rows } = await query('SELECT * FROM devices ORDER BY name');
  res.json(rows.map(publicDevice));
});

app.get('/api/devices/:id', requireApp, async (req, res) => {
  const { rows } = await query('SELECT * FROM devices WHERE id = $1', [req.params.id]);
  if (!rows[0]) return res.status(404).json({ error: 'No existe' });
  const latest = await query(
    'SELECT * FROM readings WHERE device_id = $1 ORDER BY recorded_at DESC LIMIT 1', [req.params.id]);
  const th = await query('SELECT metric, min_value, max_value FROM thresholds WHERE device_id = $1', [req.params.id]);
  res.json({
    device: publicDevice(rows[0]),
    latest: latest.rows[0] || null,
    thresholds: Object.fromEntries(th.rows.map((t) => [t.metric, { min: t.min_value, max: t.max_value }])),
  });
});

// Historial agregado para gráficas: ?hours=24
app.get('/api/devices/:id/history', requireApp, async (req, res) => {
  const hours = Math.min(Math.max(Number(req.query.hours) || 24, 1), 24 * 30);
  const bucket = hours <= 6 ? '1 minute' : hours <= 48 ? '10 minutes' : '1 hour';
  const avgCols = METRICS.map((m) => `AVG(${m})::real AS ${m}`).join(', ');
  const { rows } = await query(
    `SELECT date_bin($3::interval, recorded_at, TIMESTAMPTZ '2000-01-01') AS t, ${avgCols}
       FROM readings
      WHERE device_id = $1 AND recorded_at > now() - make_interval(hours => $2)
      GROUP BY t ORDER BY t`,
    [req.params.id, hours, bucket],
  );
  res.json(rows);
});

// Alertas: lecturas fuera del rango óptimo en las últimas ?hours=24
app.get('/api/devices/:id/alerts', requireApp, async (req, res) => {
  const hours = Math.min(Math.max(Number(req.query.hours) || 24, 1), 24 * 30);
  const values = METRICS.map((m) => `('${m}', r.${m})`).join(', ');
  const { rows } = await query(
    `SELECT r.recorded_at AS t, v.metric, v.value, th.min_value AS min, th.max_value AS max
       FROM readings r
       CROSS JOIN LATERAL (VALUES ${values}) AS v(metric, value)
       JOIN thresholds th ON th.device_id = r.device_id AND th.metric = v.metric
      WHERE r.device_id = $1 AND r.recorded_at > now() - make_interval(hours => $2)
        AND v.value IS NOT NULL
        AND ((th.min_value IS NOT NULL AND v.value < th.min_value) OR (th.max_value IS NOT NULL AND v.value > th.max_value))
      ORDER BY r.recorded_at DESC
      LIMIT 500`,
    [req.params.id, hours]);
  res.json(rows);
});

app.post('/api/devices/:id/pump', requireApp, async (req, res) => {
  const body = z.object({ on: z.boolean() }).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: 'Se espera { "on": true|false }' });
  const { rows } = await query(
    'UPDATE devices SET pump_on = $2 WHERE id = $1 RETURNING *', [req.params.id, body.data.on]);
  if (!rows[0]) return res.status(404).json({ error: 'No existe' });
  io.to(req.params.id).emit('device', publicDevice(rows[0]));
  res.json(publicDevice(rows[0]));
});

app.put('/api/devices/:id/thresholds', requireApp, async (req, res) => {
  const body = z.partialRecord(z.enum(METRICS), z.object({ min: num, max: num })).safeParse(req.body);
  if (!body.success) return res.status(400).json({ error: body.error.issues });
  for (const [metric, { min, max }] of Object.entries(body.data)) {
    await query(
      `INSERT INTO thresholds (device_id, metric, min_value, max_value) VALUES ($1,$2,$3,$4)
       ON CONFLICT (device_id, metric) DO UPDATE SET min_value = $3, max_value = $4`,
      [req.params.id, metric, min ?? null, max ?? null]);
  }
  res.json({ ok: true });
});

// Exportar a CSV (se abre directo en Excel): ?hours=168
app.get('/api/devices/:id/export.csv', async (req, res) => {
  const token = req.query.token || (req.headers.authorization || '').replace(/^Bearer\s+/i, '');
  if (token !== APP_TOKEN) return res.status(401).send('No autorizado');
  const hours = Math.min(Math.max(Number(req.query.hours) || 168, 1), 24 * 365);
  const { rows } = await query(
    `SELECT to_char(recorded_at AT TIME ZONE $3, 'YYYY-MM-DD HH24:MI:SS') AS fecha, ${METRICS.join(', ')}, pump_state
       FROM readings WHERE device_id = $1 AND recorded_at > now() - make_interval(hours => $2)
      ORDER BY recorded_at`,
    [req.params.id, hours, process.env.TZ_REPORT || 'America/Guayaquil']);
  const cols = ['fecha', ...METRICS, 'pump_state'];
  const csv = [cols.join(';'), ...rows.map((r) => cols.map((c) => r[c] ?? '').join(';'))].join('\n');
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${req.params.id}.csv"`);
  res.send('﻿' + csv);
});

app.get('/health', (_req, res) => res.json({ ok: true }));

// ---------- WebSocket (Socket.IO) ----------
io.use((socket, next) => {
  if (socket.handshake.auth?.token === APP_TOKEN) return next();
  next(new Error('No autorizado'));
});
io.on('connection', (socket) => {
  socket.on('subscribe', (deviceId) => socket.join(String(deviceId)));
  socket.on('unsubscribe', (deviceId) => socket.leave(String(deviceId)));
});

app.use((err, _req, res, _next) => {
  console.error(err);
  res.status(500).json({ error: 'Error interno' });
});

server.listen(PORT, () => console.log(`Hidropónico API escuchando en :${PORT}`));
