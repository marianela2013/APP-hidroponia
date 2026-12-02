import { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';

type Props = { label: string; value: boolean; onChange: (v: boolean) => void; disabled?: boolean };

const W = 190;
const H = 84;
const KNOB = H - 8;

export function PumpSwitch({ label, value, onChange, disabled }: Props) {
  const anim = useRef(new Animated.Value(value ? 1 : 0)).current;
  useEffect(() => {
    Animated.timing(anim, { toValue: value ? 1 : 0, duration: 180, useNativeDriver: false }).start();
  }, [value, anim]);

  const bg = anim.interpolate({ inputRange: [0, 1], outputRange: ['#D6D6D6', '#7EE05C'] });
  const left = anim.interpolate({ inputRange: [0, 1], outputRange: [4, W - KNOB - 4] });

  return (
    <View style={styles.wrap}>
      <Text style={styles.label}>{label}</Text>
      <Pressable onPress={() => !disabled && onChange(!value)} accessibilityRole="switch" accessibilityState={{ checked: value, disabled }}>
        <Animated.View style={[styles.track, { backgroundColor: bg, opacity: disabled ? 0.5 : 1 }]}>
          <Animated.View style={[styles.knob, { left }]} />
        </Animated.View>
      </Pressable>
      <Text style={styles.state}>{value ? 'ENCENDIDA' : 'APAGADA'}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { alignItems: 'center', marginVertical: 12 },
  label: { fontSize: 15, color: '#444', marginBottom: 8 },
  track: { width: W, height: H, borderRadius: H / 2, justifyContent: 'center' },
  knob: { position: 'absolute', width: KNOB, height: KNOB, borderRadius: KNOB / 2, backgroundColor: '#AFAFAF' },
  state: { marginTop: 6, fontSize: 12, color: '#888', letterSpacing: 1 },
});
