import { useEffect, useState } from 'react';
import { ActivityIndicator, Platform, Pressable, StatusBar as RNStatusBar, StyleSheet, Text, View } from 'react-native';
import { StatusBar } from 'expo-status-bar';
import type { Metric } from './src/api';
import { AppConfig, loadConfig, saveConfig } from './src/config';
import { useDevice } from './src/useDevice';
import { colors } from './src/theme';
import { IconBell, IconChart, IconHome, IconSettings } from './src/components/Icons';
import { HomeScreen, statusOf, SENSORS } from './src/screens/HomeScreen';
import { HistoryScreen } from './src/screens/HistoryScreen';
import { AlertsScreen } from './src/screens/AlertsScreen';
import { SettingsScreen } from './src/screens/SettingsScreen';

type Tab = 'home' | 'history' | 'alerts' | 'settings';

export default function App() {
  const [cfg, setCfg] = useState<AppConfig | null>(null);
  useEffect(() => { loadConfig().then(setCfg); }, []);
  if (!cfg) return <ActivityIndicator style={{ flex: 1, backgroundColor: colors.forest }} color={colors.leaf} />;
  return <Main cfg={cfg} onSave={async (c) => { await saveConfig(c); setCfg(c); }} />;
}

function Main({ cfg, onSave }: { cfg: AppConfig; onSave: (c: AppConfig) => void }) {
  const [tab, setTab] = useState<Tab>('home');
  const [metric, setMetric] = useState<Metric>('temperature');
  const state = useDevice(cfg);
  const activeAlerts = SENSORS.filter((s) => {
    const st = statusOf(state.latest?.[s.metric], state.thresholds[s.metric]);
    return st === 'low' || st === 'high';
  }).length;

  const tabs = [
    { key: 'home', label: 'Inicio', Icon: IconHome },
    { key: 'history', label: 'Historial', Icon: IconChart },
    { key: 'alerts', label: 'Alertas', Icon: IconBell, badge: activeAlerts },
    { key: 'settings', label: 'Ajustes', Icon: IconSettings },
  ] as const;

  return (
    <View style={[styles.root, { backgroundColor: tab === 'home' ? colors.forest : colors.bg }]}>
      <StatusBar style={tab === 'home' ? 'light' : 'dark'} />
      <View style={{ flex: 1, backgroundColor: colors.bg }}>
        {tab === 'home' && (
          <HomeScreen state={state} demo={cfg.demo} onOpenMetric={(m) => { setMetric(m); setTab('history'); }} />
        )}
        {tab === 'history' && <HistoryScreen cfg={cfg} thresholds={state.thresholds} metric={metric} onMetric={setMetric} />}
        {tab === 'alerts' && <AlertsScreen cfg={cfg} />}
        {tab === 'settings' && (
          <SettingsScreen
            cfg={cfg}
            thresholds={state.thresholds}
            onSaveThresholds={state.saveThresholds}
            onSave={(c) => { onSave(c); setTab('home'); }}
          />
        )}
      </View>

      <View style={styles.tabbar}>
        {tabs.map(({ key, label, Icon, ...rest }) => {
          const on = tab === key;
          const badge = 'badge' in rest ? rest.badge : 0;
          return (
            <Pressable key={key} style={styles.tabItem} onPress={() => setTab(key)}>
              <View style={[styles.tabIcon, on && { backgroundColor: colors.leafSoft }]}>
                <Icon size={22} color={on ? colors.forest : colors.textMuted} />
                {badge > 0 && (
                  <View style={styles.badge}><Text style={styles.badgeText}>{badge}</Text></View>
                )}
              </View>
              <Text style={[styles.tabLabel, on && styles.tabLabelOn]}>{label}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight : Platform.OS === 'ios' ? 50 : 0 },
  tabbar: { flexDirection: 'row', backgroundColor: colors.card, borderTopWidth: 1, borderTopColor: colors.line,
    paddingBottom: Platform.OS === 'ios' ? 24 : 8, paddingTop: 6 },
  tabItem: { flex: 1, alignItems: 'center' },
  tabIcon: { paddingHorizontal: 16, paddingVertical: 4, borderRadius: 14 },
  tabLabel: { fontSize: 11, color: colors.textMuted, marginTop: 2, fontWeight: '600' },
  tabLabelOn: { color: colors.forest },
  badge: { position: 'absolute', top: -2, right: 6, minWidth: 17, height: 17, borderRadius: 9, backgroundColor: colors.bad,
    alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  badgeText: { color: '#fff', fontSize: 10, fontWeight: '800' },
});
