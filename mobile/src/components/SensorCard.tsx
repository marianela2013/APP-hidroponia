import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { colors, radius, shadow, Status, statusColor, statusLabel, statusSoft } from '../theme';

type Props = {
  label: string;
  unit: string;
  value: number | null | undefined;
  decimals?: number;
  scale: { min: number; max: number };
  range?: { min: number | null; max: number | null };
  status: Status;
  icon: (p: { size?: number; color?: string }) => React.ReactElement;
  accent: string;
  trend: number[];
  onPress?: () => void;
};

// Tarjeta de sensor: valor, estado, zona óptima y tendencia reciente.
export function SensorCard({ label, unit, value, decimals = 1, scale, range, status, icon: Icon, accent, trend, onPress }: Props) {
  const has = typeof value === 'number';
  const bad = status === 'low' || status === 'high';
  const tone = bad ? colors.bad : accent;
  return (
    <Pressable onPress={onPress} style={[styles.card, bad && styles.cardBad]}>
      <View style={styles.top}>
        <View style={[styles.iconWrap, { backgroundColor: bad ? colors.badSoft : `${accent}1A` }]}>
          <Icon size={20} color={tone} />
        </View>
        <View style={[styles.chip, { backgroundColor: statusSoft(status) }]}>
          <View style={[styles.chipDot, { backgroundColor: statusColor(status) }]} />
          <Text style={[styles.chipText, { color: statusColor(status) }]}>{statusLabel(status)}</Text>
        </View>
      </View>

      <Text style={styles.label}>{label}</Text>
      <Text style={[styles.value, bad && { color: colors.bad }]}>
        {has ? value!.toFixed(decimals) : '--'}
        <Text style={styles.unit}> {unit}</Text>
      </Text>

      <RangeTrack value={value} scale={scale} range={range} color={tone} />
      {range?.min != null && range?.max != null && (
        <Text style={styles.rangeText}>Óptimo {range.min} – {range.max} {unit}</Text>
      )}
      <Sparkline data={trend} color={tone} />
    </Pressable>
  );
}

function RangeTrack({ value, scale, range, color }: Pick<Props, 'value' | 'scale' | 'range'> & { color: string }) {
  const pct = (v: number) => `${Math.min(Math.max(((v - scale.min) / (scale.max - scale.min)) * 100, 0), 100)}%` as const;
  return (
    <View style={styles.track}>
      {range?.min != null && range?.max != null && (
        <View style={[styles.zone, { left: pct(range.min), width: `${((range.max - range.min) / (scale.max - scale.min)) * 100}%` }]} />
      )}
      {typeof value === 'number' && <View style={[styles.marker, { left: pct(value), borderColor: color }]} />}
    </View>
  );
}

function Sparkline({ data, color }: { data: number[]; color: string }) {
  const [w, setW] = useState(0);
  const h = 28;
  let path = '';
  if (data.length > 1 && w > 0) {
    const lo = Math.min(...data);
    const hi = Math.max(...data);
    const span = hi - lo || 1;
    path = data
      .map((v, i) => `${i ? 'L' : 'M'}${((i / (data.length - 1)) * w).toFixed(1)},${(h - 2 - ((v - lo) / span) * (h - 4)).toFixed(1)}`)
      .join(' ');
  }
  return (
    <View style={{ height: h, marginTop: 8 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {path ? (
        <Svg width={w} height={h}>
          <Path d={`${path} L${w},${h} L0,${h} Z`} fill={color} opacity={0.08} />
          <Path d={path} stroke={color} strokeWidth={1.8} fill="none" strokeLinejoin="round" />
        </Svg>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flex: 1, minWidth: 150, backgroundColor: colors.card, borderRadius: radius.md, padding: 14, ...shadow,
    borderWidth: 1.5, borderColor: 'transparent' },
  cardBad: { borderColor: colors.bad, backgroundColor: '#FFFBFA' },
  top: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  iconWrap: { width: 36, height: 36, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  chip: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 8, paddingVertical: 3, borderRadius: 20 },
  chipDot: { width: 6, height: 6, borderRadius: 3, marginRight: 5 },
  chipText: { fontSize: 11, fontWeight: '700' },
  label: { marginTop: 12, fontSize: 13, color: colors.textSoft, fontWeight: '500' },
  value: { fontSize: 28, fontWeight: '700', color: colors.text, marginTop: 2, letterSpacing: -0.5 },
  unit: { fontSize: 13, fontWeight: '500', color: colors.textMuted },
  track: { height: 6, borderRadius: 3, backgroundColor: colors.line, marginTop: 10, justifyContent: 'center' },
  zone: { position: 'absolute', height: 6, borderRadius: 3, backgroundColor: '#BFE8CF' },
  marker: { position: 'absolute', width: 14, height: 14, borderRadius: 7, marginLeft: -7, backgroundColor: '#fff', borderWidth: 3 },
  rangeText: { fontSize: 10.5, color: colors.textMuted, marginTop: 6 },
});
