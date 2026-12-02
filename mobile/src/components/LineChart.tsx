import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Line, Polyline, Rect } from 'react-native-svg';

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
  const pad = (hi - lo) * 0.1;
  lo -= pad; hi += pad;
  const t0 = new Date(points[0].t).getTime();
  const t1 = new Date(points[points.length - 1].t).getTime();
  const X = (t: string) => ((new Date(t).getTime() - t0) / Math.max(t1 - t0, 1)) * w;
  const Y = (v: number) => height - ((v - lo) / (hi - lo)) * height;
  const fmt = (t: number) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

  return (
    <View>
      <View style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <Svg width={w} height={height}>
            {band && band.min != null && band.max != null && (
              <Rect x={0} y={Y(band.max)} width={w} height={Y(band.min) - Y(band.max)} fill={color} opacity={0.08} />
            )}
            {[0.25, 0.5, 0.75].map((f) => (
              <Line key={f} x1={0} x2={w} y1={height * f} y2={height * f} stroke="#EEE" />
            ))}
            <Polyline points={points.map((p) => `${X(p.t)},${Y(p.v)}`).join(' ')} fill="none" stroke={color} strokeWidth={2} />
          </Svg>
        )}
        <Text style={[styles.axis, { top: 0 }]}>{hi.toFixed(1)}{unit}</Text>
        <Text style={[styles.axis, { bottom: 0 }]}>{lo.toFixed(1)}{unit}</Text>
      </View>
      <View style={styles.row}>
        <Text style={styles.time}>{fmt(t0)}</Text>
        <Text style={styles.time}>{fmt(t1)}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { textAlign: 'center', color: '#888', marginVertical: 40 },
  axis: { position: 'absolute', left: 4, fontSize: 10, color: '#999' },
  row: { flexDirection: 'row', justifyContent: 'space-between', marginTop: 4 },
  time: { fontSize: 11, color: '#999' },
});
