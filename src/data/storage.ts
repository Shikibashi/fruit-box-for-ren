import AsyncStorage from '@react-native-async-storage/async-storage';
import type { OrientationMode } from '../domain/fruitBox';
import type { ThemeMode } from '../theme/colors';

const KEYS = {
  HIGH_SCORE: 'fruitbox:highScore',
  LIGHT_COLORS: 'fruitbox:lightColors',
  HAPTICS_ENABLED: 'fruitbox:hapticsEnabled',
  ORIENTATION_MODE: 'fruitbox:orientationMode',
  BGM_ENABLED: 'fruitbox:bgmEnabled',
  LEADERBOARD: 'fruitbox:leaderboard',
  THEME_MODE: 'fruitbox:themeMode',
} as const;

export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  date: string;
}

export interface PersistedSettings {
  highScore: number;
  lightColors: boolean;
  hapticsEnabled: boolean;
  orientationMode: OrientationMode;
  bgmEnabled: boolean;
  themeMode: ThemeMode;
}

const DEFAULTS: PersistedSettings = {
  highScore: 0,
  lightColors: false,
  hapticsEnabled: true,
  orientationMode: 'portrait',
  bgmEnabled: true,
  themeMode: 'system',
};

export async function loadSettings(): Promise<PersistedSettings> {
  try {
    const entries = await AsyncStorage.multiGet([
      KEYS.HIGH_SCORE,
      KEYS.LIGHT_COLORS,
      KEYS.HAPTICS_ENABLED,
      KEYS.ORIENTATION_MODE,
      KEYS.BGM_ENABLED,
      KEYS.THEME_MODE,
    ]);

    const map = new Map(entries);
    const rawHigh = map.get(KEYS.HIGH_SCORE);
    const rawLight = map.get(KEYS.LIGHT_COLORS);
    const rawHaptics = map.get(KEYS.HAPTICS_ENABLED);
    const rawOrient = map.get(KEYS.ORIENTATION_MODE);
    const rawBgm = map.get(KEYS.BGM_ENABLED);
    const rawTheme = map.get(KEYS.THEME_MODE);

    return {
      highScore: rawHigh ? Math.max(0, parseInt(rawHigh, 10) || 0) : DEFAULTS.highScore,
      lightColors: rawLight === 'true',
      hapticsEnabled: rawHaptics === null || rawHaptics === undefined ? DEFAULTS.hapticsEnabled : rawHaptics === 'true',
      orientationMode: rawOrient === 'landscape' ? 'landscape' : 'portrait',
      bgmEnabled: rawBgm === null || rawBgm === undefined ? DEFAULTS.bgmEnabled : rawBgm === 'true',
      themeMode: rawTheme === 'light' || rawTheme === 'dark' ? rawTheme : 'system',
    };
  } catch {
    return { ...DEFAULTS };
  }
}

let highestSavedScore = 0;

export async function saveHighScore(highScore: number): Promise<void> {
  if (highScore <= highestSavedScore) return;
  highestSavedScore = highScore;
  try {
    await AsyncStorage.setItem(KEYS.HIGH_SCORE, String(highScore));
  } catch {
    // Ignore storage write errors
  }
}

export async function saveLightColors(lightColors: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.LIGHT_COLORS, String(lightColors));
  } catch {
    // Ignore storage write errors
  }
}

export async function saveHapticsEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.HAPTICS_ENABLED, String(enabled));
  } catch {
    // Ignore storage write errors
  }
}

export async function saveOrientationMode(mode: OrientationMode): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.ORIENTATION_MODE, mode);
  } catch {
    // Ignore storage write errors
  }
}

export async function saveBgmEnabled(enabled: boolean): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.BGM_ENABLED, String(enabled));
  } catch {
    // Ignore storage write errors
  }
}

export async function saveThemeMode(mode: ThemeMode): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.THEME_MODE, mode);
  } catch {
    // Ignore storage write errors
  }
}

export async function loadLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const raw = await AsyncStorage.getItem(KEYS.LEADERBOARD);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function saveLeaderboard(entries: LeaderboardEntry[]): Promise<void> {
  try {
    await AsyncStorage.setItem(KEYS.LEADERBOARD, JSON.stringify(entries));
  } catch {
    // Ignore storage write errors
  }
}
