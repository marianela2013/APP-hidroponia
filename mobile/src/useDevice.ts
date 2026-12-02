import { useCallback, useEffect, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { api, Device, Reading, Thresholds } from './api';
import type { AppConfig } from './config';
import { DEMO_THRESHOLDS, demoDevice, demoReading } from './demo';

const OFFLINE_AFTER_MS = 30_000; // sin datos por 30 s => sistema desconectado

export function useDevice(cfg: AppConfig) {
  const [device, setDevice] = useState<Device | null>(null);
  const [latest, setLatest] = useState<Reading | null>(null);
  const [thresholds, setThresholds] = useState<Thresholds>({});
  const [error, setError] = useState<string | null>(null);
  const [socketConnected, setSocketConnected] = useState(false);
  const [now, setNow] = useState(Date.now());

  const refresh = useCallback(async () => {
    if (cfg.demo) return;
    try {
      const data = await api.getDevice(cfg);
      setDevice(data.device);
      setLatest(data.latest);
      setThresholds(data.thresholds);
      setError(null);
    } catch (e: any) {
      setError(`No se pudo conectar al servidor (${e.message})`);
    }
  }, [cfg]);

  useEffect(() => {
    if (!cfg.demo) return;
    let pump = false;
    setThresholds(DEMO_THRESHOLDS);
    setError(null);
    const push = () => {
      setDevice((d) => { pump = d?.pumpOn ?? pump; return demoDevice(pump); });
      setLatest(demoReading(pump));
      setNow(Date.now());
    };
    push();
    const id = setInterval(push, 3000);
    return () => clearInterval(id);
  }, [cfg]);

  useEffect(() => {
    if (cfg.demo) return;
    refresh();
    const socket: Socket = io(cfg.serverUrl, { auth: { token: cfg.appToken }, transports: ['websocket'] });
    socket.on('connect', () => {
      setSocketConnected(true);
      socket.emit('subscribe', cfg.deviceId);
      refresh(); // al reconectar, ponerse al día
    });
    socket.on('disconnect', () => setSocketConnected(false));
    socket.on('reading', (r: Reading) => {
      setLatest(r);
      setDevice((d) => (d ? { ...d, lastSeenAt: r.recorded_at } : d));
    });
    socket.on('device', (d: Device) => setDevice(d));
    const tick = setInterval(() => setNow(Date.now()), 5000);
    return () => {
      clearInterval(tick);
      socket.disconnect();
    };
  }, [cfg, refresh]);

  const setPump = useCallback(
    async (on: boolean) => {
      setDevice((d) => (d ? { ...d, pumpOn: on } : d)); // respuesta inmediata en la UI
      if (cfg.demo) return;
      try {
        setDevice(await api.setPump(cfg, on));
      } catch (e: any) {
        setDevice((d) => (d ? { ...d, pumpOn: !on } : d));
        setError(`No se pudo cambiar la bomba (${e.message})`);
      }
    },
    [cfg],
  );

  const online = !!device?.lastSeenAt && now - new Date(device.lastSeenAt).getTime() < OFFLINE_AFTER_MS;

  return { device, latest, thresholds, error, online, socketConnected, setPump, refresh };
}
