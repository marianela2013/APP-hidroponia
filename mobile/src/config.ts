import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppConfig = {
  serverUrl: string; // p.ej. https://aquasense-api.onrender.com
  appToken: string;
  deviceId: string;
};

const KEY = 'aquasense:config';

export const DEFAULT_CONFIG: AppConfig = {
  serverUrl: 'http://192.168.1.100:3000',
  appToken: 'dev-token',
  deviceId: 'aquasense-01',
};

export async function loadConfig(): Promise<AppConfig> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    return raw ? { ...DEFAULT_CONFIG, ...JSON.parse(raw) } : DEFAULT_CONFIG;
  } catch {
    return DEFAULT_CONFIG;
  }
}

export async function saveConfig(cfg: AppConfig) {
  await AsyncStorage.setItem(KEY, JSON.stringify(cfg));
}
