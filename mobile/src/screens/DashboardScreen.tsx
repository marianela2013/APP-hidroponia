import { RefreshControl, ScrollView, StyleSheet, Text, View } from 'react-native';
import { METRIC_INFO, Metric, isOutOfRange } from '../api';
import { Gauge } from '../components/Gauge';
import { GradientBar } from '../components/GradientBar';
import { PumpSwitch } from '../components/PumpSwitch';
import type { useDevice } from '../useDevice';

type Props = { state: ReturnType<typeof useDevice>; demo?: boolean };

const WATER: Metric[] = ['water_temp', 'ph', 'ec'];
const EXTRA: Metric[] = ['tds', 'water_level', 'light'];
const RED = '#E53935';

export function DashboardScreen({ state, demo }: Props) {
  const { device, latest, thresholds, error, online, setPump, refresh } = state;
  const bad = (m: Metric) => isOutOfRange(latest?.[m], thresholds[m]);
  const t = METRIC_INFO.temperature;
  const h = METRIC_INFO.humidity;

  // Alertas: valores fuera del rango configurado
  const alerts = (Object.keys(thresholds) as Metric[]).flatMap((m) => {
    const v = latest?.[m];
    const th = thresholds[m];
    if (typeof v !== 'number' || !th) return [];
    if (th.min != null && v < th.min) return [`${METRIC_INFO[m].label} baja: ${v}${METRIC_INFO[m].unit} (mín ${th.min})`];
    if (th.max != null && v > th.max) return [`${METRIC_INFO[m].label} alta: ${v}${METRIC_INFO[m].unit} (máx ${th.max})`];
    return [];
  });

  const extras = EXTRA.filter((m) => typeof latest?.[m] === 'number');

  return (
    <ScrollView contentContainerStyle={styles.content} refreshControl={<RefreshControl refreshing={false} onRefresh={refresh} />}>
      <Text style={styles.school}>ESCUELA SUPERIOR{'\n'}POLITÉCNICA DE CHIMBORAZO</Text>
      <Text style={styles.brand}>AQUA SENSE 🌱</Text>

      {demo && <Text style={styles.demo}>MODO DEMOSTRACIÓN · datos simulados (cámbialo en Ajustes)</Text>}
      {error && <Text style={styles.error}>{error}</Text>}
      {!online && device && (
        <Text style={styles.warn}>
          Sistema hidropónico sin conexión
          {device.lastSeenAt ? ` · último dato ${new Date(device.lastSeenAt).toLocaleString()}` : ''}
        </Text>
      )}
      {alerts.map((a) => (
        <Text key={a} style={styles.alert}>⚠ {a}</Text>
      ))}

      <View style={styles.gauges}>
        <Gauge label="Temperatura" value={latest?.temperature} min={t.min} max={t.max} unit={t.unit} color={bad('temperature') ? RED : '#4CEB1C'} />
        <Gauge label="Humedad" value={latest?.humidity} min={h.min} max={h.max} unit={h.unit} color={bad('humidity') ? RED : '#232B55'} />
      </View>

      <Text style={styles.section}>Solución nutritiva</Text>
      <View style={styles.gauges}>
        {WATER.map((m) => (
          <Gauge key={m} size={105} label={METRIC_INFO[m].label} value={latest?.[m]} min={METRIC_INFO[m].min}
            max={METRIC_INFO[m].max} unit={METRIC_INFO[m].unit}
            color={bad(m) ? RED : { water_temp: '#00897B', ph: '#8E24AA', ec: '#2E9E2E' }[m as 'ph']} />
        ))}
      </View>
      <Text style={styles.ranges}>
        {WATER.filter((m) => thresholds[m]).map((m) => `${METRIC_INFO[m].label}: ${thresholds[m]!.min}–${thresholds[m]!.max}`).join('   ·   ')}
      </Text>

      <PumpSwitch label="Bomba" value={!!device?.pumpOn} onChange={setPump} disabled={!device} />
      {device && latest?.pump_state != null && latest.pump_state !== device.pumpOn && (
        <Text style={styles.pending}>Esperando a que el sistema aplique el cambio…</Text>
      )}

      <GradientBar label="Temperatura" value={latest?.temperature} min={t.min} max={t.max} unit={t.unit}
        colors={['#6DB33F', '#7AB648', '#E8893A', '#FF8A3D', '#D71A0A']} />
      <GradientBar label="Humedad" value={latest?.humidity} min={h.min} max={h.max} unit={h.unit}
        colors={['#0A5CFF', '#A9C4FF', '#C7A39A', '#FF6A00']} />

      {extras.length > 0 && (
        <View style={styles.cards}>
          {extras.map((m) => (
            <View key={m} style={[styles.card, bad(m) && styles.cardBad]}>
              <Text style={styles.cardLabel}>{METRIC_INFO[m].label}</Text>
              <Text style={[styles.cardValue, bad(m) && { color: RED }]}>
                {latest![m]}
                <Text style={styles.cardUnit}> {METRIC_INFO[m].unit}</Text>
              </Text>
            </View>
          ))}
        </View>
      )}

      {latest && <Text style={styles.updated}>Actualizado: {new Date(latest.recorded_at).toLocaleTimeString()}</Text>}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  school: { textAlign: 'center', color: '#B3261E', fontSize: 22, marginTop: 8 },
  brand: { textAlign: 'center', color: '#2E9E2E', fontSize: 30, marginVertical: 8 },
  gauges: { flexDirection: 'row', justifyContent: 'space-around', marginTop: 8 },
  demo: { backgroundColor: '#E8F5E9', color: '#2E7D32', padding: 8, borderRadius: 8, textAlign: 'center', fontSize: 12, marginVertical: 4 },
  error: { backgroundColor: '#FDECEA', color: '#B3261E', padding: 10, borderRadius: 8, marginVertical: 4 },
  warn: { backgroundColor: '#FFF4E5', color: '#8A4B00', padding: 10, borderRadius: 8, marginVertical: 4 },
  alert: { backgroundColor: '#FDECEA', color: '#B3261E', fontWeight: '600', padding: 8, borderRadius: 8, marginVertical: 2 },
  section: { textAlign: 'center', fontSize: 16, fontWeight: '600', color: '#2E9E2E', marginTop: 18, marginBottom: 4 },
  ranges: { textAlign: 'center', fontSize: 11, color: '#999', marginTop: 4 },
  cardBad: { borderWidth: 1.5, borderColor: '#E53935' },
  pending: { textAlign: 'center', color: '#888', fontSize: 12 },
  cards: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginTop: 12 },
  card: { flexBasis: '47%', flexGrow: 1, backgroundColor: '#fff', borderRadius: 12, padding: 12, elevation: 1,
    shadowColor: '#000', shadowOpacity: 0.06, shadowRadius: 4 },
  cardLabel: { color: '#666', fontSize: 13 },
  cardValue: { fontSize: 24, fontWeight: '600', color: '#222', marginTop: 4 },
  cardUnit: { fontSize: 13, color: '#888', fontWeight: '400' },
  updated: { textAlign: 'center', color: '#AAA', fontSize: 12, marginTop: 16 },
});
