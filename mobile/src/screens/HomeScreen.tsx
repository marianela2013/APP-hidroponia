import { useEffect, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { METRIC_INFO, Metric } from '../api';
import { HealthRing } from '../components/HealthRing';
import { IconEC, IconHumidity, IconPH, IconPower, IconThermo, IconWaterTemp, IconWifi, Logo } from '../components/Icons';
import { SensorCard } from '../components/SensorCard';
import { colors, radius, shadow, Status } from '../theme';
import type { useDevice } from '../useDevice';

type Props = { state: ReturnType<typeof useDevice>; demo?: boolean; onOpenMetric: (m: Metric) => void };

export const SENSORS: { metric: Metric; icon: any; accent: string; decimals: number }[] = [
  { metric: 'temperature', icon: IconThermo, accent: '#F08A24', decimals: 1 },
  { metric: 'humidity', icon: IconHumidity, accent: colors.water, decimals: 0 },
  { metric: 'water_temp', icon: IconWaterTemp, accent: '#14A3A3', decimals: 1 },
  { metric: 'ph', icon: IconPH, accent: '#8C5CD6', decimals: 2 },
  { metric: 'ec', icon: IconEC, accent: colors.leaf, decimals: 2 },
];
const AMBIENT: Metric[] = ['temperature', 'humidity'];
const WATER: Metric[] = ['water_temp', 'ph', 'ec'];

export function statusOf(v: number | null | undefined, th?: { min: number | null; max: number | null }): Status {
  if (typeof v !== 'number') return 'none';
  if (th?.min != null && v < th.min) return 'low';
  if (th?.max != null && v > th.max) return 'high';
  return 'ok';
}

function ago(iso: string | null | undefined, now: number) {
  if (!iso) return 'sin datos';
  const s = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (s < 60) return `hace ${s} s`;
  if (s < 3600) return `hace ${Math.round(s / 60)} min`;
  if (s < 86400) return `hace ${Math.round(s / 3600)} h`;
  return new Date(iso).toLocaleDateString();
}

export function HomeScreen({ state, demo, onOpenMetric }: Props) {
  const { device, latest, recent, thresholds, error, online, setPump, refresh } = state;
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const statuses = SENSORS.map((s) => ({ ...s, status: statusOf(latest?.[s.metric], thresholds[s.metric]) }));
  const measured = statuses.filter((s) => s.status !== 'none');
  const bad = measured.filter((s) => s.status !== 'ok');
  const score = measured.length ? ((measured.length - bad.length) / measured.length) * 100 : null;
  const ringColor = score == null ? colors.textMuted : bad.length === 0 ? colors.leaf : bad.length === 1 ? colors.warn : colors.bad;
  const headline =
    score == null ? 'Esperando datos del sistema'
      : bad.length === 0 ? 'Tu cultivo está en condiciones óptimas'
      : `Atención: ${bad.map((b) => METRIC_INFO[b.metric].label.toLowerCase()).join(', ')} fuera de rango`;

  const card = (m: Metric) => {
    const s = statuses.find((x) => x.metric === m)!;
    return (
      <SensorCard
        key={m}
        label={METRIC_INFO[m].label}
        unit={METRIC_INFO[m].unit}
        value={latest?.[m]}
        decimals={s.decimals}
        scale={METRIC_INFO[m]}
        range={thresholds[m]}
        status={s.status}
        icon={s.icon}
        accent={s.accent}
        trend={recent.map((p) => p[m]).filter((v): v is number => typeof v === 'number')}
        onPress={() => onOpenMetric(m)}
      />
    );
  };

  const pumpPending = device && latest?.pump_state != null && latest.pump_state !== device.pumpOn;

  return (
    <ScrollView
      style={{ backgroundColor: colors.bg }}
      contentContainerStyle={{ paddingBottom: 32 }}
      refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} tintColor="#fff" />}
    >
      {/* Encabezado */}
      <View style={styles.hero}>
        <View style={styles.brandRow}>
          <Logo size={34} />
          <View style={{ flex: 1, marginLeft: 10 }}>
            <Text style={styles.brand}>Hidropónico</Text>
            <Text style={styles.org}>ESPOCH · Sistema hidropónico</Text>
          </View>
          <View style={[styles.pill, { backgroundColor: online ? 'rgba(61,190,122,0.18)' : 'rgba(255,255,255,0.1)' }]}>
            <IconWifi size={14} color={online ? colors.leaf : '#9FB5AC'} />
            <Text style={[styles.pillText, { color: online ? colors.leaf : '#9FB5AC' }]}>{online ? 'En línea' : 'Sin conexión'}</Text>
          </View>
        </View>

        <View style={styles.healthRow}>
          <HealthRing score={score} color={ringColor} />
          <View style={{ flex: 1, marginLeft: 18 }}>
            <Text style={styles.healthTitle}>{headline}</Text>
            <Text style={styles.healthSub}>
              {measured.length - bad.length} de {measured.length || SENSORS.length} sensores en rango
            </Text>
            <Text style={styles.updated}>Actualizado {ago(latest?.recorded_at, now)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.body}>
        {demo && <Text style={styles.demo}>Modo demostración · datos simulados en el celular</Text>}
        {error && <Text style={styles.error}>{error}</Text>}

        <Text style={styles.section}>Ambiente</Text>
        <View style={styles.grid}>{AMBIENT.map(card)}</View>

        <Text style={styles.section}>Solución nutritiva</Text>
        <View style={styles.grid}>{WATER.map(card)}</View>

        <Text style={styles.section}>Control</Text>
        <View style={styles.pumpCard}>
          <Pressable
            onPress={() => device && setPump(!device.pumpOn)}
            disabled={!device}
            style={({ pressed }) => [
              styles.pumpBtn,
              { backgroundColor: device?.pumpOn ? colors.leaf : colors.line, transform: [{ scale: pressed ? 0.95 : 1 }] },
            ]}
            accessibilityRole="switch"
            accessibilityState={{ checked: !!device?.pumpOn }}
          >
            <IconPower size={34} color={device?.pumpOn ? '#fff' : colors.textSoft} />
          </Pressable>
          <View style={{ flex: 1, marginLeft: 16 }}>
            <Text style={styles.pumpTitle}>Bomba de recirculación</Text>
            <Text style={[styles.pumpState, { color: device?.pumpOn ? colors.ok : colors.textSoft }]}>
              {device?.pumpOn ? 'Encendida' : 'Apagada'}
            </Text>
            <Text style={styles.pumpHint}>
              {pumpPending ? 'Enviando orden al sistema…' : 'Toca el botón para encender o apagar'}
            </Text>
          </View>
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.forest, paddingHorizontal: 20, paddingTop: 16, paddingBottom: 26,
    borderBottomLeftRadius: 28, borderBottomRightRadius: 28 },
  brandRow: { flexDirection: 'row', alignItems: 'center' },
  brand: { color: '#fff', fontSize: 22, fontWeight: '800', letterSpacing: -0.5 },
  org: { color: '#9FC4B3', fontSize: 12, marginTop: 1 },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: 10, paddingVertical: 5, borderRadius: 20 },
  pillText: { fontSize: 12, fontWeight: '700' },
  healthRow: { flexDirection: 'row', alignItems: 'center', marginTop: 22 },
  healthTitle: { color: '#fff', fontSize: 17, fontWeight: '700', lineHeight: 23 },
  healthSub: { color: '#BFD8CC', fontSize: 13, marginTop: 6 },
  updated: { color: '#7FA796', fontSize: 12, marginTop: 4 },
  body: { paddingHorizontal: 16, paddingTop: 4 },
  demo: { marginTop: 12, backgroundColor: colors.leafSoft, color: colors.forestSoft, padding: 8, borderRadius: radius.sm,
    textAlign: 'center', fontSize: 12, fontWeight: '600' },
  error: { marginTop: 12, backgroundColor: colors.badSoft, color: colors.bad, padding: 10, borderRadius: radius.sm, fontSize: 13 },
  section: { fontSize: 15, fontWeight: '800', color: colors.text, marginTop: 22, marginBottom: 10, letterSpacing: -0.2 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12 },
  pumpCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: colors.card, borderRadius: radius.md, padding: 16, ...shadow },
  pumpBtn: { width: 78, height: 78, borderRadius: 39, alignItems: 'center', justifyContent: 'center' },
  pumpTitle: { fontSize: 15, fontWeight: '700', color: colors.text },
  pumpState: { fontSize: 22, fontWeight: '800', marginTop: 2 },
  pumpHint: { fontSize: 12, color: colors.textMuted, marginTop: 4 },
});
