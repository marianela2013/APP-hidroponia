import type { AppConfig } from './config';

export type Metric = 'temperature' | 'humidity' | 'water_temp' | 'ph' | 'ec' | 'tds' | 'water_level' | 'light';

export type Reading = {
  recorded_at: string;
  pump_state?: boolean | null;
} & Partial<Record<Metric, number | null>>;

export type HistoryPoint = { t: string } & Partial<Record<Metric, number | null>>;

export type Device = {
  id: string;
  name: string;
  pumpOn: boolean;
  pumpMode: 'manual' | 'auto';
  lastSeenAt: string | null;
};

export type Thresholds = Partial<Record<Metric, { min: number | null; max: number | null }>>;

export function isOutOfRange(v: number | null | undefined, th?: { min: number | null; max: number | null }) {
  if (typeof v !== 'number' || !th) return false;
  return (th.min != null && v < th.min) || (th.max != null && v > th.max);
}

export const METRIC_INFO: Record<Metric, { label: string; unit: string; min: number; max: number }> = {
  temperature: { label: 'Temperatura', unit: '°C', min: 0, max: 40 },
  humidity: { label: 'Humedad', unit: '%', min: 0, max: 100 },
  water_temp: { label: 'Temp. agua', unit: '°C', min: 0, max: 40 },
  ph: { label: 'pH', unit: '', min: 0, max: 14 },
  ec: { label: 'Conductividad', unit: 'mS/cm', min: 0, max: 4 },
  tds: { label: 'TDS', unit: 'ppm', min: 0, max: 2000 },
  water_level: { label: 'Nivel de agua', unit: '%', min: 0, max: 100 },
  light: { label: 'Luz', unit: 'lx', min: 0, max: 50000 },
};

async function request<T>(cfg: AppConfig, path: string, init?: RequestInit): Promise<T> {
  const res = await fetch(`${cfg.serverUrl.replace(/\/$/, '')}${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${cfg.appToken}`,
      ...(init?.headers || {}),
    },
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json() as Promise<T>;
}

export const api = {
  getDevice: (cfg: AppConfig) =>
    request<{ device: Device; latest: Reading | null; thresholds: Thresholds }>(cfg, `/api/devices/${cfg.deviceId}`),
  getHistory: (cfg: AppConfig, hours: number) =>
    request<HistoryPoint[]>(cfg, `/api/devices/${cfg.deviceId}/history?hours=${hours}`),
  setPump: (cfg: AppConfig, on: boolean) =>
    request<Device>(cfg, `/api/devices/${cfg.deviceId}/pump`, { method: 'POST', body: JSON.stringify({ on }) }),
};
