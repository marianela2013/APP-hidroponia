import { StyleSheet, Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

// Anillo de "salud del cultivo": porcentaje de sensores dentro de su rango óptimo.
export function HealthRing({ score, size = 112, color }: { score: number | null; size?: number; color: string }) {
  const stroke = 10;
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = score ?? 0;
  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size} style={{ transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="rgba(255,255,255,0.15)" strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none"
          strokeDasharray={`${(pct / 100) * c} ${c}`} strokeLinecap="round" />
      </Svg>
      <View style={[StyleSheet.absoluteFill, styles.center]}>
        <Text style={styles.score}>{score == null ? '--' : Math.round(score)}<Text style={styles.pct}>%</Text></Text>
        <Text style={styles.caption}>salud</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { alignItems: 'center', justifyContent: 'center' },
  score: { color: '#fff', fontSize: 30, fontWeight: '800', letterSpacing: -1 },
  pct: { fontSize: 14, fontWeight: '600' },
  caption: { color: 'rgba(255,255,255,0.7)', fontSize: 11, marginTop: -2 },
});
