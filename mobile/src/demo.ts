// Modo demostración: genera datos simulados en el propio celular.
// Sirve para mostrar la app sin tener todavía el servidor publicado.
import type { AlertRow, Device, HistoryPoint, Metric, Reading, Thresholds } from './api';

const wave = (t: number, period: number) => Math.sin((t / period) * 2 * Math.PI);
const noise = (a: number) => (Math.random() - 0.5) * a;
const r = (v: number, d = 1) => Math.round(v * 10 ** d) / 10 ** d;

function sample(t: number) {
  const h = t / 3_600_000; // horas
  return {
    temperature: r(25 + 3 * wave(h, 24) + noise(0.6)),
    humidity: r(70 - 10 * wave(h, 24) + noise(1.5)),
    water_temp: r(24 + 1.5 * wave(h, 24) + noise(0.2)),
    ph: r(6.9 + 0.7 * wave(h, 2) + noise(0.06), 2), // a ratos supera 7.5 para mostrar alertas
    ec: r(1.25 + 0.4 * wave(h, 13) + noise(0.05), 2),
  };
}

export let DEMO_THRESHOLDS: Thresholds = {
  temperature: { min: 15, max: 35 },
  humidity: { min: 40, max: 90 },
  water_temp: { min: 18, max: 30 },
  ph: { min: 6.0, max: 7.5 },
  ec: { min: 0.5, max: 2.0 },
};

export const demoDevice = (pumpOn: boolean): Device => ({
  id: 'demo', name: 'HIDROPÓNICO', pumpOn, pumpMode: 'manual', lastSeenAt: new Date().toISOString(),
});

export const demoReading = (pumpOn: boolean): Reading => ({
  recorded_at: new Date().toISOString(), pump_state: pumpOn, ...sample(Date.now()),
});

export function demoHistory(hours: number): HistoryPoint[] {
  const step = hours <= 6 ? 60_000 : hours <= 48 ? 600_000 : 3_600_000;
  const now = Date.now();
  const out: HistoryPoint[] = [];
  for (let t = now - hours * 3_600_000; t <= now; t += step) out.push({ t: new Date(t).toISOString(), ...sample(t) });
  return out;
}

export function setDemoThresholds(th: Thresholds) {
  DEMO_THRESHOLDS = { ...DEMO_THRESHOLDS, ...th };
}

export function demoAlerts(hours: number): AlertRow[] {
  const out: AlertRow[] = [];
  for (const p of demoHistory(hours).reverse()) {
    for (const m of Object.keys(DEMO_THRESHOLDS) as Metric[]) {
      const v = p[m];
      const th = DEMO_THRESHOLDS[m];
      if (typeof v !== 'number' || !th) continue;
      if ((th.min != null && v < th.min) || (th.max != null && v > th.max)) {
        out.push({ t: p.t, metric: m, value: v, min: th.min, max: th.max });
      }
    }
  }
  return out;
}
