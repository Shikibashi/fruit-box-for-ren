import { useColorScheme } from 'react-native';

export type ThemeMode = 'system' | 'light' | 'dark';

export interface ThemeColors {
  isDark: boolean;
  frameBg: string;
  boardBg: string;
  titleBg: string;
  cardBg: string;
  cardBorder: string;
  surfaceSubtle: string;
  surfaceBorder: string;
  textPrimary: string;
  textSecondary: string;
  accentGreen: string;
  accentOrange: string;
  accentRed: string;
  pillBg: string;
  pillLabel: string;
  timerTrackBg: string;
  timerTrackBorder: string;
  timerLabel: string;
}

export const LIGHT_THEME: ThemeColors = {
  isDark: false,
  frameBg: '#00C24E',
  boardBg: '#F2FBEF',
  titleBg: '#EEF9EA',
  cardBg: '#FFFFFF',
  cardBorder: '#66BB6A',
  surfaceSubtle: '#F2FBEF',
  surfaceBorder: '#C8E6C9',
  textPrimary: '#2E7D32',
  textSecondary: '#5D4037',
  accentGreen: '#00B84C',
  accentOrange: '#FF7A00',
  accentRed: '#FF3B1F',
  pillBg: '#FFFFFF',
  pillLabel: '#009E3D',
  timerTrackBg: '#E8F7E6',
  timerTrackBorder: '#66BB6A',
  timerLabel: '#FFFFFF',
};

export const DARK_THEME: ThemeColors = {
  isDark: true,
  frameBg: '#0B2E1A',
  boardBg: '#121E17',
  titleBg: '#101C15',
  cardBg: '#1A2B21',
  cardBorder: '#2E7D32',
  surfaceSubtle: '#15241B',
  surfaceBorder: '#264231',
  textPrimary: '#A5D6A7',
  textSecondary: '#C8E6C9',
  accentGreen: '#4ADE80',
  accentOrange: '#FFA726',
  accentRed: '#FF5252',
  pillBg: '#1A2B21',
  pillLabel: '#81C784',
  timerTrackBg: '#1A2B21',
  timerTrackBorder: '#2E7D32',
  timerLabel: '#C8E6C9',
};

export function useTheme(mode: ThemeMode): ThemeColors {
  const systemScheme = useColorScheme();
  const isDark = mode === 'dark' || (mode === 'system' && systemScheme === 'dark');
  return isDark ? DARK_THEME : LIGHT_THEME;
}
