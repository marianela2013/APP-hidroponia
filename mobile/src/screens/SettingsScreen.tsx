import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import type { AppConfig } from '../config';

type Props = { cfg: AppConfig; onSave: (c: AppConfig) => void };

export function SettingsScreen({ cfg, onSave }: Props) {
  const [form, setForm] = useState(cfg);
  const [saved, setSaved] = useState(false);
  const field = (key: 'serverUrl' | 'appToken' | 'deviceId', label: string, hint: string, secure = false) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={String(form[key])}
        editable={!form.demo}
        onChangeText={(v) => { setForm({ ...form, [key]: v.trim() }); setSaved(false); }}
        autoCapitalize="none"
        autoCorrect={false}
        secureTextEntry={secure}
        placeholder={hint}
      />
    </>
  );

  return (
    <ScrollView contentContainerStyle={styles.content}>
      <View style={styles.demoRow}>
        <View style={{ flex: 1 }}>
          <Text style={styles.demoTitle}>Modo demostración</Text>
          <Text style={styles.demoHint}>Muestra datos simulados sin conectarse al servidor. Desactívalo para usar el sistema real.</Text>
        </View>
        <Switch value={form.demo} onValueChange={(v) => { setForm({ ...form, demo: v }); setSaved(false); }}
          trackColor={{ true: '#7EE05C', false: '#CCC' }} />
      </View>
      {field('serverUrl', 'URL del servidor', 'https://mi-servidor.com')}
      {field('appToken', 'Token de la app', 'token', true)}
      {field('deviceId', 'ID del sistema hidropónico', 'aquasense-01')}
      <Pressable style={styles.btn} onPress={() => { onSave(form); setSaved(true); }}>
        <Text style={styles.btnText}>Guardar</Text>
      </Pressable>
      {saved && <Text style={styles.ok}>✔ Guardado. Reconectando…</Text>}
      <Text style={styles.version}>AquaSense v1.0.0</Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 16 },
  demoRow: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#fff', borderRadius: 12, padding: 14, gap: 12,
    borderWidth: 1, borderColor: '#E3F2E3' },
  demoTitle: { fontSize: 15, fontWeight: '600', color: '#2E9E2E' },
  demoHint: { fontSize: 12, color: '#777', marginTop: 2 },
  label: { fontSize: 13, color: '#555', marginTop: 14, marginBottom: 4 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 12, fontSize: 15 },
  btn: { backgroundColor: '#2E9E2E', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 24 },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  ok: { color: '#2E9E2E', textAlign: 'center', marginTop: 10 },
  version: { color: '#AAA', textAlign: 'center', marginTop: 40, fontSize: 12 },
});
