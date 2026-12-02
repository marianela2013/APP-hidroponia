import { useEffect, useState } from 'react';
import { ActivityIndicator, Pressable, SafeAreaView, StyleSheet, Text, View, Platform, StatusBar as RNStatusBar } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { AppConfig, loadConfig, saveConfig } from './src/config';
import { useDevice } from './src/useDevice';
import { DashboardScreen } from './src/screens/DashboardScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type Tab = 'dashboard' | 'history' | 'settings';

export default function App() {
  const [cfg, setCfg] = useState<AppConfig | null>(null);
  useEffect(() => { loadConfig().then(setCfg); }, []);
  if (!cfg) return <ActivityIndicator style={{ flex: 1 }} color="#2E9E2E" />;
  return <Main cfg={cfg} onSave={async (c) => { await saveConfig(c); setCfg(c); }} />;
}

function Main({ cfg, onSave }: { cfg: AppConfig; onSave: (c: AppConfig) => void }) {
  const [tab, setTab] = useState<Tab>('dashboard');
  const state = useDevice(cfg);

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar style="dark" />
      <View style={styles.header}>
        <Text style={styles.title}>{state.device?.name ?? 'AQUA SENSE'}</Text>
        <View style={[styles.dot, { backgroundColor: state.online ? '#5BC236' : '#C8C8C8' }]} />
        <Text style={styles.status}>{state.online ? 'En línea' : 'Desconectado'}</Text>
      </View>

      <View style={{ flex: 1 }}>
        {tab === 'dashboard' && <DashboardScreen state={state} demo={cfg.demo} />}
        {tab === 'history' && <HistoryScreen cfg={cfg} thresholds={state.thresholds} />}
        {tab === 'settings' && <SettingsScreen cfg={cfg} onSave={(c) => { onSave(c); setTab('dashboard'); }} />}
      </View>

      <View style={styles.tabbar}>
        {([
          ['dashboard', '🌱', 'Panel'],
          ['history', '📈', 'Historial'],
          ['settings', '⚙️', 'Ajustes'],
        ] as const).map(([key, icon, label]) => (
          <Pressable key={key} style={styles.tabItem} onPress={() => setTab(key)}>
            <Text style={styles.tabIcon}>{icon}</Text>
            <Text style={[styles.tabLabel, tab === key && styles.tabLabelOn]}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: '#FAFAFA', paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : 0 },
  header: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: 20, paddingVertical: 12 },
  title: { fontSize: 24, fontWeight: '700', color: '#222' },
  dot: { width: 10, height: 10, borderRadius: 5, marginLeft: 10 },
  status: { marginLeft: 6, color: '#888', fontSize: 12 },
  tabbar: { flexDirection: 'row', borderTopWidth: 1, borderTopColor: '#EEE', backgroundColor: '#fff', paddingBottom: 6 },
  tabItem: { flex: 1, alignItems: 'center', paddingVertical: 8 },
  tabIcon: { fontSize: 20 },
  tabLabel: { fontSize: 11, color: '#888', marginTop: 2 },
  tabLabelOn: { color: '#2E9E2E', fontWeight: '600' },
});
