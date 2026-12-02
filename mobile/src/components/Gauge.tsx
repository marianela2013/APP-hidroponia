import { StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';

type Props = {
  label: string;
  value: number | null | undefined;
  min: number;
  max: number;
  unit: string;
  color: string;
  size?: number;
};

const START = 135; // grados: el arco va de abajo-izquierda a abajo-derecha (270°)
const SWEEP = 270;

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.cos(rad), y: cy + r * Math.sin(rad) };
}

function arc(cx: number, cy: number, r: number, from: number, to: number) {
  const a = polar(cx, cy, r, from);
  const b = polar(cx, cy, r, to);
  const large = to - from > 180 ? 1 : 0;
  return `M ${a.x} ${a.y} A ${r} ${r} 0 ${large} 1 ${b.x} ${b.y}`;
}

export function Gauge({ label, value, min, max, unit, color, size = 150 }: Props) {
  const stroke = size * 0.11;
  const r = (size - stroke) / 2;
  const c = size / 2;
  const has = typeof value === 'number';
  const pct = has ? Math.min(Math.max((value! - min) / (max - min), 0), 1) : 0;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={{ width: size, height: size }}>
        <Svg width={size} height={size}>
          <Path d={arc(c, c, r, START, START + SWEEP)} stroke="#E0E0E0" strokeWidth={stroke} strokeLinecap="round" fill="none" />
          {pct > 0.005 && (
            <Path d={arc(c, c, r, START, START + SWEEP * pct)} stroke={color} strokeWidth={stroke} strokeLinecap="round" fill="none" />
          )}
        </Svg>
        <View style={styles.center} pointerEvents="none">
          <Text style={[styles.value, { color }]}>
            {has ? Math.round(value! * 10) / 10 : '--'}
            <Text style={styles.unit}>{unit}</Text>
          </Text>
        </View>
        <Text style={[styles.scale, { left: size * 0.26 }]}>{min}</Text>
        <Text style={[styles.scale, { right: size * 0.22 }]}>{max}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center' },
  label: { fontSize: 15, color: '#444', marginBottom: 6 },
  center: { ...StyleSheet.absoluteFill, alignItems: 'center', justifyContent: 'center' },
  value: { fontSize: 24, fontWeight: '500' },
  unit: { fontSize: 11 },
  scale: { position: 'absolute', bottom: 2, fontSize: 11, color: '#AAA' },
});
