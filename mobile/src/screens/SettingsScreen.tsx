import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { METRIC_INFO, Metric, Thresholds } from '../api';
import type { AppConfig } from '../config';
import { colors, radius, shadow } from '../theme';
import { SENSORS } from './HomeScreen';

type Props = {
  cfg: AppConfig;
  onSave: (c: AppConfig) => void;
  thresholds: Thresholds;
  onSaveThresholds: (t: Thresholds) => Promise<void>;
};

export function SettingsScreen({ cfg, onSave, thresholds, onSaveThresholds }: Props) {
  const [form, setForm] = useState(cfg);
  const [saved, setSaved] = useState(false);
  const [ranges, setRanges] = useState<Record<string, { min: string; max: string }>>(() =>
    Object.fromEntries(SENSORS.map((s) => [s.metric, {
      min: thresholds[s.metric]?.min?.toString() ?? '',
      max: thresholds[s.metric]?.max?.toString() ?? '',
    }])),
  );
  const [rangeMsg, setRangeMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const saveRanges = async () => {
    const out: Thresholds = {};
    for (const s of SENSORS) {
      const r = ranges[s.metric];
      const min = r.min.trim() === '' ? null : Number(r.min.replace(',', '.'));
      const max = r.max.trim() === '' ? null : Number(r.max.replace(',', '.'));
      if ((min != null && isNaN(min)) || (max != null && isNaN(max)) || (min != null && max != null && min >= max)) {
        setRangeMsg({ ok: false, text: `Revisa el rango de ${METRIC_INFO[s.metric].label}: el mínimo debe ser menor que el máximo.` });
        return;
      }
      out[s.metric as Metric] = { min, max };
    }
    try {
      await onSaveThresholds(out);
      setRangeMsg({ ok: true, text: 'Rangos guardados ✔' });
    } catch (e: any) {
      setRangeMsg({ ok: false, text: `No se pudo guardar (${e.message})` });
    }
  };

  const field = (key: 'serverUrl' | 'appToken' | 'deviceId', label: string, hint: string, secure = false) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={[styles.input, form.demo && { opacity: 0.5 }]}
        value={String(form[key])}
        editable={!form.demo}
        onChangeText={(v) => { setForm({ ...form, [key]: v.trim() }); setSaved(false); }}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry={secure}
        placeholder={hint}
        placeholderTextColor={colors.textMuted}
      />
    </>
  );

  return (
    <ScrollView style={{ backgroundColor: colors.bg }} contentContainerStyle={styles.content} keyboardShouldPersistTaps="handled">
      <Text style={styles.title}>Ajustes</Text>

      <Text style={styles.section}>Rangos óptimos del cultivo</Text>
      <View style={styles.card}>
        <Text style={styles.help}>Fuera de estos valores, el parámetro se marca en rojo y se registra una alerta.</Text>
        {SENSORS.map((s) => {
          const Icon = s.icon;
          const info = METRIC_INFO[s.metric];
          return (
            <View key={s.metric} style={styles.rangeRow}>
              <Icon size={18} color={s.accent} />
              <Text style={styles.rangeLabel}>{info.label}{info.unit ? ` (${info.unit})` : ''}</Text>
              {(['min', 'max'] as const).map((k) => (
                <TextInput
                  key={k}
                  style={styles.rangeInput}
                  value={ranges[s.metric][k]}
                  onChangeText={(v) => { setRanges({ ...ranges, [s.metric]: { ...ranges[s.metric], [k]: v } }); setRangeMsg(null); }}
                  keyboardType="decimal-pad"
                  placeholder={k === 'min' ? 'mín' : 'máx'}
                  placeholderTextColor={colors.textMuted}
                />
              ))}
            </View>
          );
        })}
        <Pressable style={styles.btn} onPress={saveRanges}>
          <Text style={styles.btnText}>Guardar rangos</Text>
        </Pressable>
        {rangeMsg && <Text style={[styles.msg, { color: rangeMsg.ok ? colors.ok : colors.bad }]}>{rangeMsg.text}</Text>}
      </View>

      <Text style={styles.section}>Conexión</Text>
      <View style={styles.card}>
        <View style={styles.demoRow}>
          <View style={{ flex: 1 }}>
            <Text style={styles.demoTitle}>Modo demostración</Text>
            <Text style={styles.help}>Muestra datos simulados sin servidor. Desactívalo para recibir los datos reales (ESP32 o Wokwi).</Text>
          </View>
          <Switch value={form.demo} onValueChange={(v) => { setForm({ ...form, demo: v }); setSaved(false); }}
            trackColor={{ true: colors.leaf, false: '#CCD5CF' }} thumbColor="#fff" />
        </View>
        {field('serverUrl', 'URL del servidor', 'https://hidroponico-api.onrender.com')}
        {field('appToken', 'Token de la app', 'token', true)}
        {field('deviceId', 'ID del sistema hidropónico', 'hidroponico-01')}
        <Pressable style={styles.btn} onPress={() => { onSave(form); setSaved(true); }}>
          <Text style={styles.btnText}>Guardar conexión</Text>
        </Pressable>
        {saved && <Text style={[styles.msg, { color: colors.ok }]}>✔ Guardado. Reconectando…</Text>}
      </View>

      <Text style={styles.version}>Hidropónico v2.2.0 · ESPOCH</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800', color: colors.text, letterSpacing: -0.5, marginTop: 8 },
  section: { fontSize: 15, fontWeight: '800', color: colors.text, marginTop: 20, marginBottom: 10 },
  card: { backgroundColor: colors.card, borderRadius: radius.md, padding: 14, ...shadow },
  help: { fontSize: 12, color: colors.textSoft, lineHeight: 17 },
  rangeRow: { flexDirection: 'row', alignItems: 'center', gap: 8, marginTop: 12 },
  rangeLabel: { flex: 1, fontSize: 13, color: colors.text, fontWeight: '600' },
  rangeInput: { width: 64, borderWidth: 1, borderColor: colors.line, borderRadius: 8, paddingVertical: 7, paddingHorizontal: 8,
    textAlign: 'center', fontSize: 14, color: colors.text, backgroundColor: colors.bg },
  demoRow: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 4 },
  demoTitle: { fontSize: 15, fontWeight: '700', color: colors.forest, marginBottom: 2 },
  label: { fontSize: 12, color: colors.textSoft, marginTop: 12, marginBottom: 4, fontWeight: '600' },
  input: { backgroundColor: colors.bg, borderWidth: 1, borderColor: colors.line, borderRadius: 10, padding: 12, fontSize: 15, color: colors.text },
  btn: { backgroundColor: colors.forest, borderRadius: 12, padding: 13, alignItems: 'center', marginTop: 16 },
  btnText: { color: '#fff', fontWeight: '700', fontSize: 15 },
  msg: { textAlign: 'center', marginTop: 8, fontSize: 13 },
  version: { color: colors.textMuted, textAlign: 'center', marginTop: 28, fontSize: 12 },
});
