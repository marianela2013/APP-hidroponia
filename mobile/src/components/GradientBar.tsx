import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Line, Polygon, Stop } from 'react-native-svg';

type Props = {
  label: string;
  value: number | null | undefined;
  min: number;
  max: number;
  unit: string;
  colors: string[]; // de izquierda a derecha
  height?: number;
};

// Barra en forma de cuña con degradado y un marcador en el valor actual.
export function GradientBar({ label, value, min, max, unit, colors, height = 70 }: Props) {
  const [w, setW] = useState(0);
  const has = typeof value === 'number';
  const pct = has ? Math.min(Math.max((value! - min) / (max - min), 0), 1) : 0;
  const x = pct * w;
  const id = `g-${label.replace(/\W/g, '')}`;
  const top = (px: number) => height - (height * 0.3 + (height * 0.7 * px) / Math.max(w, 1)) ;

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <View style={{ height: height + 22 }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
        {w > 0 && (
          <Svg width={w} height={height} style={{ marginTop: 22 }}>
            <Defs>
              <LinearGradient id={id} x1="0" y1="0" x2="1" y2="0">
                {colors.map((c, i) => (
                  <Stop key={i} offset={i / (colors.length - 1)} stopColor={c} />
                ))}
              </LinearGradient>
            </Defs>
            <Polygon points={`0,${height} 0,${top(0)} ${w},${top(w)} ${w},${height}`} fill={`url(#${id})`} />
            {has && <Line x1={x} y1={top(x) - 8} x2={x} y2={height} stroke="#555" strokeWidth={1} opacity={0.6} />}
          </Svg>
        )}
        {has && w > 0 && (
          <View style={[styles.badge, { left: Math.min(Math.max(x - 28, 0), w - 56), top: top(x) - 14 }]}>
            <Text style={styles.badgeText}>
              {Math.round(value! * 10) / 10}
              <Text style={{ fontSize: 10 }}>{unit}</Text>
            </Text>
          </View>
        )}
      </View>
      <View style={styles.scale}>
        <Text style={styles.scaleText}>{min}</Text>
        <Text style={styles.scaleText}>{max}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginVertical: 10 },
  label: { textAlign: 'center', fontSize: 15, color: '#444' },
  badge: {
    position: 'absolute', width: 56, backgroundColor: '#fff', borderRadius: 4, paddingVertical: 3,
    alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.15, shadowRadius: 3, elevation: 2,
  },
  badgeText: { fontSize: 18, color: '#C9D94A', fontWeight: '600' },
  scale: { flexDirection: 'row', justifyContent: 'space-between' },
  scaleText: { fontSize: 15, color: '#555' },
});
