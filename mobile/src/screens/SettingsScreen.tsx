import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput } from 'react-native';
import type { AppConfig } from '../config';

type Props = { cfg: AppConfig; onSave: (c: AppConfig) => void };

export function SettingsScreen({ cfg, onSave }: Props) {
  const [form, setForm] = useState(cfg);
  const [saved, setSaved] = useState(false);
  const field = (key: keyof AppConfig, label: string, hint: string, secure = false) => (
    <>
      <Text style={styles.label}>{label}</Text>
      <TextInput
        style={styles.input}
        value={form[key]}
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
  label: { fontSize: 13, color: '#555', marginTop: 14, marginBottom: 4 },
  input: { backgroundColor: '#fff', borderWidth: 1, borderColor: '#DDD', borderRadius: 10, padding: 12, fontSize: 15 },
  btn: { backgroundColor: '#2E9E2E', borderRadius: 10, padding: 14, alignItems: 'center', marginTop: 24 },
  btnText: { color: '#fff', fontWeight: '600', fontSize: 16 },
  ok: { color: '#2E9E2E', textAlign: 'center', marginTop: 10 },
  version: { color: '#AAA', textAlign: 'center', marginTop: 40, fontSize: 12 },
});
