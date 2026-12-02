import { useEffect, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { AlertRow, api, METRIC_INFO, Metric } from '../api';
import type { AppConfig } from '../config';
import { demoAlerts } from '../demo';
import { colors, radius, shadow } from '../theme';
import { SENSORS } from './HomeScreen';

type Episode = { metric: Metric; start: string; end: string; peak: number; kind: 'low' | 'high'; min: number | null; max: number | null; count: number };

// Agrupa lecturas consecutivas fuera de rango del mismo sensor en un solo "evento"
function toEpisodes(rows: AlertRow[]): Episode[] {
  const GAP = 20 * 60_000; // si pasan más de 20 min, es otro evento
  const open = new Map<string, Episode>();
  const out: Episode[] = [];
  for (const r of rows) {
    const kind = r.min != null && r.value < r.min ? 'low' : 'high';
    const key = `${r.metric}-${kind}`;
    const ep = open.get(key);
    if (ep && new Date(ep.start).getTime() - new Date(r.t).getTime() <= GAP) {
      ep.start = r.t;
      ep.count++;
      ep.peak = kind === 'high' ? Math.max(ep.peak, r.value) : Math.min(ep.peak, r.value);
    } else {
      const n: Episode = { metric: r.metric, start: r.t, end: r.t, peak: r.value, kind, min: r.min, max: r.max, count: 1 };
      open.set(key, n);
      out.push(n);
    }
  }
  return out.sort((a, b) => b.end.localeCompare(a.end));
}

const RANGES = [{ label: '24 h', hours: 24 }, { label: '7 días', hours: 168 }];

export function AlertsScreen({ cfg }: { cfg: AppConfig }) {
  const [hours, setHours] = useState(24);
  const [episodes, setEpisodes] = useState<Episode[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let alive = true;
    const load = () =>
      (cfg.demo ? Promise.resolve(demoAlerts(hours)) : api.getAlerts(cfg, hours))
        .then((rows) => { if (alive) { setEpisodes(toEpisodes(rows)); setError(null); } })
        .catch((e) => alive && setError(e.message));
    load();
    const id = setInterval(load, 30_000);
    return () => { alive = false; clearInterval(id); };
  }, [cfg, hours]);

  const time = (iso: string) =>
    new Date(iso).toLocaleString([], { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content}>
      <Text style={styles.title}>Alertas</Text>
      <Text style={styles.subtitle}>Momentos en que un parámetro salió de su rango óptimo</Text>

      <View style={styles.seg}>
        {RANGES.map((r) => (
          <Pressable key={r.hours} onPress={() => setHours(r.hours)} style={[styles.segItem, hours === r.hours && styles.segOn]}>
            <Text style={[styles.segText, hours === r.hours && styles.segTextOn]}>{r.label}</Text>
          </Pressable>
        ))}
      </View>

      {error && <Text style={styles.error}>No se pudieron cargar las alertas ({error})</Text>}

      <View style={styles.summary}>
        {SENSORS.map((s) => {
          const n = episodes.filter((e) => e.metric === s.metric).length;
          return (
            <View key={s.metric} style={styles.sumItem}>
              <Text style={[styles.sumN, { color: n ? colors.bad : colors.ok }]}>{n}</Text>
              <Text style={styles.sumL} numberOfLines={1}>{METRIC_INFO[s.metric].label}</Text>
            </View>
          );
        })}
      </View>

      {episodes.length === 0 && !error && (
        <View style={styles.empty}>
          <Text style={styles.emptyTitle}>Sin alertas</Text>
          <Text style={styles.emptyText}>Todos los parámetros se mantuvieron dentro de su rango.</Text>
        </View>
      )}

      {episodes.slice(0, 60).map((e, i) => {
        const s = SENSORS.find((x) => x.metric === e.metric)!;
        const Icon = s.icon;
        const info = METRIC_INFO[e.metric];
        const limit = e.kind === 'high' ? `máx ${e.max}` : `mín ${e.min}`;
        return (
          <View key={i} style={styles.item}>
            <View style={styles.itemIcon}><Icon size={18} color={colors.bad} /></View>
            <View style={{ flex: 1 }}>
              <Text style={styles.itemTitle}>{info.label} {e.kind === 'high' ? 'alta' : 'baja'}</Text>
              <Text style={styles.itemText}>
                {e.kind === 'high' ? 'Pico' : 'Mínimo'} de {e.peak.toFixed(s.decimals)} {info.unit} ({limit})
              </Text>
              <Text style={styles.itemTime}>
                {e.start === e.end ? time(e.end) : `${time(e.start)} → ${time(e.end)}`}
              </Text>
            </View>
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.5, marginTop: 8 },
  subtitle: { fontSize: 13, color: colors.textSoft, marginTop: 2, marginBottom: 14 },
  seg: { flexDirection: 'row', backgroundColor: '#E4EAE5', borderRadius: 12, padding: 3, marginBottom: 14 },
  segItem: { flex: 1, paddingVertical: 8, borderRadius: 10, alignItems: 'center' },
  segOn: { backgroundColor: colors.card },
  segText: { color: colors.textSoft, fontWeight: '600' },
  segTextOn: { color: colors.forest },
  summary: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.md, paddingVertical: 12, ...shadow, marginBottom: 14 },
  sumItem: { flex: 1, alignItems: 'center', paddingHorizontal: 2 },
  sumN: { fontSize: 22, fontWeight: '800' },
  sumL: { fontSize: 10, color: colors.textSoft, marginTop: 2 },
  empty: { alignItems: 'center', padding: 30 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.ok },
  emptyText: { fontSize: 13, color: colors.textSoft, marginTop: 4, textAlign: 'center' },
  item: { flexDirection: 'row', backgroundColor: colors.card, borderRadius: radius.sm, padding: 12, marginBottom: 8,
    borderLeftWidth: 4, borderLeftColor: colors.bad, ...shadow, elevation: 1 },
  itemIcon: { width: 34, height: 34, borderRadius: 10, backgroundColor: colors.badSoft, alignItems: 'center', justifyContent: 'center', marginRight: 12 },
  itemTitle: { fontSize: 14, fontWeight: '700', color: colors.text },
  itemText: { fontSize: 13, color: colors.textSoft, marginTop: 1 },
  itemTime: { fontSize: 11, color: colors.textMuted, marginTop: 3 },
  error: { color: colors.bad, marginBottom: 8 },
});
