import { useEffect, useMemo, useState } from 'react';
import { Linking, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { api, HistoryPoint, METRIC_INFO, Metric, Thresholds } from '../api';
import { LineChart } from '../components/LineChart';
import type { AppConfig } from '../config';
import { demoHistory } from '../demo';
import { colors, radius, shadow } from '../theme';
import { SENSORS } from './HomeScreen';

const RANGES = [
  { label: '6 h', hours: 6 },
  { label: '24 h', hours: 24 },
  { label: '7 días', hours: 168 },
];

type Props = { cfg: AppConfig; thresholds: Thresholds; metric: Metric; onMetric: (m: Metric) => void };

export function HistoryScreen({ cfg, thresholds, metric, onMetric }: Props) {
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

  const sensor = SENSORS.find((s) => s.metric === metric)!;
  const info = METRIC_INFO[metric];
  const th = thresholds[metric];
  const points = useMemo(
    () => data.filter((p) => typeof p[metric] === 'number').map((p) => ({ t: p.t, v: p[metric] as number })),
    [data, metric],
  );
  const vals = points.map((p) => p.v);
  const stats = vals.length
    ? {
        min: Math.min(...vals),
        max: Math.max(...vals),
        avg: vals.reduce((a, b) => a + b, 0) / vals.length,
        inRange: th ? (vals.filter((v) => (th.min == null || v >= th.min) && (th.max == null || v <= th.max)).length / vals.length) * 100 : null,
      }
    : null;
  const fmt = (v: number) => v.toFixed(sensor.decimals);

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Historial</Text>
      <Text style={styles.subtitle}>Evolución de cada parámetro del cultivo</Text>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.chips}>
        {SENSORS.map((s) => {
          const on = s.metric === metric;
          const Icon = s.icon;
          return (
            <Pressable key={s.metric} onPress={() => onMetric(s.metric)}
              style={[styles.chip, on && { backgroundColor: colors.forest, borderColor: colors.forest }]}>
              <Icon size={16} color={on ? '#fff' : s.accent} />
              <Text style={[styles.chipText, on && { color: '#fff' }]}>{METRIC_INFO[s.metric].label}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      <View style={styles.seg}>
        {RANGES.map((r) => (
          <Pressable key={r.hours} onPress={() => setHours(r.hours)} style={[styles.segItem, hours === r.hours && styles.segOn]}>
            <Text style={[styles.segText, hours === r.hours && styles.segTextOn]}>{r.label}</Text>
          </Pressable>
        ))}
      </View>

      {error && <Text style={styles.error}>No se pudo cargar el historial ({error})</Text>}

      <View style={styles.card}>
        <View style={styles.cardHead}>
          <Text style={styles.cardTitle}>{info.label}</Text>
          {th?.min != null && th?.max != null && (
            <View style={styles.legend}>
              <View style={[styles.legendBox, { backgroundColor: colors.leaf }]} />
              <Text style={styles.legendText}>zona óptima {th.min}–{th.max} {info.unit}</Text>
            </View>
          )}
        </View>
        <LineChart points={points} color={sensor.accent} unit={info.unit} band={th} height={220} />
      </View>

      {stats && (
        <View style={styles.stats}>
          <Stat label="Mínimo" value={`${fmt(stats.min)} ${info.unit}`} />
          <Stat label="Promedio" value={`${fmt(stats.avg)} ${info.unit}`} />
          <Stat label="Máximo" value={`${fmt(stats.max)} ${info.unit}`} />
          {stats.inRange != null && (
            <Stat label="Tiempo en rango" value={`${Math.round(stats.inRange)} %`}
              color={stats.inRange >= 90 ? colors.ok : stats.inRange >= 70 ? colors.warn : colors.bad} />
          )}
        </View>
      )}

      <Pressable
        style={[styles.exportBtn, cfg.demo && { opacity: 0.5 }]}
        disabled={cfg.demo}
        onPress={() => {
          const url = api.exportUrl(cfg, hours);
          if (Platform.OS === 'web') window.open(url, '_blank');
          else Linking.openURL(url);
        }}
      >
        <Text style={styles.exportText}>Descargar datos para Excel (.csv)</Text>
      </Pressable>
      {cfg.demo && <Text style={styles.note}>La descarga está disponible al conectar con el servidor real.</Text>}
    </ScrollView>
  );
}

function Stat({ label, value, color }: { label: string; value: string; color?: string }) {
  return (
    <View style={styles.stat}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, color ? { color } : null]}>{value}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.5, marginTop: 8 },
  subtitle: { fontSize: 13, color: colors.textSoft, marginTop: 2 },
  chips: { gap: 8, paddingVertical: 14 },
  chip: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 8, borderRadius: 20,
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line },
  chipText: { fontSize: 13, fontWeight: '600', color: colors.text },
  seg: { flexDirection: 'row', backgroundColor: '#E4EAE5', borderRadius: 12, padding: 3, marginBottom: 14 },
  segItem: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  segOn: { backgroundColor: colors.card, ...shadow, elevation: 1 },
  segText: { color: colors.textSoft, fontWeight: '600' },
  segTextOn: { color: colors.forest },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: 14, ...shadow },
  cardHead: { marginBottom: 10 },
  cardTitle: { fontSize: 16, fontWeight: '800', color: colors.text },
  legend: { flexDirection: 'row', alignItems: 'center', marginTop: 4 },
  legendBox: { width: 12, height: 8, borderRadius: 2, opacity: 0.25, marginRight: 6 },
  legendText: { fontSize: 11, color: colors.textMuted },
  stats: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  stat: { flexGrow: 1, flexBasis: '45%', backgroundColor: colors.card, borderRadius: radius.sm, padding: 12, ...shadow, elevation: 1 },
  statLabel: { fontSize: 12, color: colors.textSoft },
  statValue: { fontSize: 18, fontWeight: '800', color: colors.text, marginTop: 2 },
  exportBtn: { marginTop: 16, borderWidth: 1.5, borderColor: colors.forest, borderRadius: radius.sm, padding: 13, alignItems: 'center' },
  exportText: { color: colors.forest, fontWeight: '700' },
  note: { textAlign: 'center', fontSize: 11, color: colors.textMuted, marginTop: 6 },
  error: { color: colors.bad, marginBottom: 8 },
});
