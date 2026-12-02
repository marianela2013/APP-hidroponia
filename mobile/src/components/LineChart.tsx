import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, Line, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { colors } from '../theme';

type Props = {
  points: { t: string; v: number }[];
  color: string;
  unit: string;
  band?: { min: number | null; max: number | null };
  height?: number;
};

export function LineChart({ points, color, unit, band, height = 200 }: Props) {
  const [w, setW] = useState(0);
  if (points.length < 2) {
    return <Text style={styles.empty}>Aún no hay suficientes datos para graficar.</Text>;
  }
  const vals = points.map((p) => p.v);
  let lo = Math.min(...vals, band?.min ?? Infinity);
  let hi = Math.max(...vals, band?.max ?? -Infinity);
  if (hi - lo < 1e-6) { hi += 1; lo -= 1; }
  const pad = (hi - lo) * 0.12;
  lo -= pad; hi += pad;
  const t0 = new Date(points[0].t).getTime();
  const t1 = new Date(points[points.length - 1].t).getTime();
  const left = 34;
  const cw = Math.max(w - left, 1);
  const X = (t: string) => left + ((new Date(t).getTime() - t0) / Math.max(t1 - t0, 1)) * cw;
  const Y = (v: number) => height - ((v - lo) / (hi - lo)) * height;
  const out = (v: number) => (band?.min != null && v < band.min) || (band?.max != null && v > band.max);
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${X(p.t).toFixed(1)},${Y(p.v).toFixed(1)}`).join(' ');
  const multiDay = t1 - t0 > 36 * 3600_000;
  const fmt = (t: number) =>
    multiDay
      ? new Date(t).toLocaleDateString([], { day: '2-digit', month: 'short' })
      : new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  const ticks = [hi - pad, (hi + lo) / 2, lo + pad];
  // reducir puntos rojos para no saturar
  const step = Math.max(1, Math.floor(points.length / 80));

  return (
    <View>
      <View style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <Svg width={w} height={height}>
            <Defs>
              <LinearGradient id="area" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0" stopColor={color} stopOpacity={0.25} />
                <Stop offset="1" stopColor={color} stopOpacity={0} />
              </LinearGradient>
            </Defs>
            {band && band.min != null && band.max != null && (
              <Rect x={left} y={Y(band.max)} width={cw} height={Y(band.min) - Y(band.max)} fill={colors.leaf} opacity={0.1} />
            )}
            {ticks.map((v) => (
              <Line key={v} x1={left} x2={w} y1={Y(v)} y2={Y(v)} stroke={colors.line} strokeDasharray="3 4" />
            ))}
            <Path d={`${line} L${X(points[points.length - 1].t)},${height} L${left},${height} Z`} fill="url(#area)" />
            <Path d={line} fill="none" stroke={color} strokeWidth={2.2} strokeLinejoin="round" />
            {points.filter((p, i) => i % step === 0 && out(p.v)).map((p) => (
              <Circle key={p.t} cx={X(p.t)} cy={Y(p.v)} r={2.6} fill={colors.bad} />
            ))}
          </Svg>
        )}
        {ticks.map((v) => (
          <Text key={v} style={[styles.axis, { top: Y(v) - 7 }]}>{v.toFixed(Math.abs(hi - lo) < 5 ? 1 : 0)}</Text>
        ))}
      </View>
      <View style={[styles.row, { marginLeft: left }]}>
        <Text style={styles.time}>{fmt(t0)}</Text>
        <Text style={styles.time}>{fmt((t0 + t1) / 2)}</Text>
        <Text style={styles.time}>{fmt(t1)}</Text>
      </View>
      <Text style={styles.unitNote}>Unidad: {unit || '—'} · puntos rojos = fuera de rango</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', color: colors.textMuted, marginVertical: 40 },
  axis: { position: 'absolute', left: 0, width: 30, textAlign: 'right', fontSize: 10, color: colors.textMuted },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 6 },
  time: { fontSize: 11, color: colors.textMuted },
  unitNote: { fontSize: 10.5, color: colors.textMuted, marginTop: 8 },
});
