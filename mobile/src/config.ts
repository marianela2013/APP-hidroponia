import AsyncStorage from '@react-native-async-storage/async-storage';

export type AppConfig = {
  serverUrl: string; // p.ej. https://hidroponico-api.onrender.com
  appToken: string;
  deviceId: string;
  demo: boolean; // true = datos simulados en el celular (sin servidor)
};

const KEY = 'hidroponico:config';

export const DEFAULT_CONFIG: AppConfig = {
  serverUrl: 'http://192.168.1.100:3000',
  appToken: 'dev-token',
  deviceId: 'hidroponico-01',
  demo: true,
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
