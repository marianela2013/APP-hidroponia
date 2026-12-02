import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, HistoryPoint, METRIC_INFO, Metric, Thresholds } from '../api';
import { LineChart } from '../components/LineChart';
import type { AppConfig } from '../config';
import { demoHistory } from '../demo';

const RANGES = [
  { label: '6 h', hours: 6 },
  { label: '24 h', hours: 24 },
  { label: '7 días', hours: 168 },
];
const COLORS: Record<Metric, string> = {
  temperature: '#E8893A', humidity: '#0A5CFF', water_temp: '#00897B', ph: '#8E24AA', ec: '#43A047',
  tds: '#6D4C41', water_level: '#039BE5', light: '#F9A825',
};

export function HistoryScreen({ cfg, thresholds }: { cfg: AppConfig; thresholds: Thresholds }) {
  const [hours, setHours] = useState(24);
  const [data, setData] = useState<HistoryPoint[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      (cfg.demo ? Promise.resolve(demoHistory(hours)) : api.getHistory(cfg, hours))
        .then((d) => { if (alive) { setData(d); setError(null); } })
        .catch((e) => alive && setError(e.message));
    load();
    const id = setInterval(load, 60_000);
    return () => { alive = false; clearInterval(id); };
  }, [cfg, hours]);

  const metrics = (Object.keys(METRIC_INFO) as Metric[]).filter((m) => data.some((p) => typeof p[m] === 'number'));

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.tabs}>
        {RANGES.map((r) => (
          <Pressable key={r.hours} onPress={() => setHours(r.hours)} style={[styles.tab, hours === r.hours && styles.tabOn]}>
            <Text style={[styles.tabText, hours === r.hours && styles.tabTextOn]}>{r.label}</Text>
          </Pressable>
        ))}
      </View>
      {error && <Text style={styles.error}>No se pudo cargar el historial ({error})</Text>}
      {metrics.length === 0 && !error && <Text style={styles.empty}>Sin datos en este periodo.</Text>}
      {metrics.map((m) => (
        <View key={m} style={styles.card}>
          <Text style={styles.title}>{METRIC_INFO[m].label}</Text>
          <LineChart
            color={COLORS[m]}
            unit={METRIC_INFO[m].unit}
            band={thresholds[m]}
            points={data.filter((p) => typeof p[m] === 'number').map((p) => ({ t: p.t, v: p[m] as number }))}
          />
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  tabs: { flexDirection: 'row', backgroundColor: '#EEE', borderRadius: 10, padding: 3, marginBottom: 12 },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  tabOn: { backgroundColor: '#fff' },
  tabText: { color: '#666' },
  tabTextOn: { color: '#2E9E2E', fontWeight: '600' },
  card: { backgroundColor: '#fff', borderRadius: 12, padding: 12, marginBottom: 12, elevation: 1,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4 },
  title: { fontSize: 15, fontWeight: '600', color: '#333', marginBottom: 8 },
  error: { color: '#B3261E', marginBottom: 8 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40 },
});
