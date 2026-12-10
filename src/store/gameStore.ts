import { create } from 'zustand';
import { Platform } from 'react-native';
import {
  AppleCellData,
  GAME_DURATION_SECONDS,
  LANDSCAPE_COLS,
  LANDSCAPE_ROWS,
  OrientationMode,
  PORTRAIT_COLS,
  PORTRAIT_ROWS,
  clearCells,
  evaluateSelection,
  generateBoard,
} from '../domain/fruitBox';
import { fetchLiveLeaderboard, postLiveScore } from '../data/leaderboardApi';
import {
  LeaderboardEntry,
  loadLeaderboard,
  loadSettings,
  saveBgmEnabled,
  saveHapticsEnabled,
  saveHighScore,
  saveLeaderboard,
  saveLightColors,
  saveOrientationMode,
  saveThemeMode,
} from '../data/storage';
import type { ThemeMode } from '../theme/colors';

export type GamePhase = 'title' | 'playing' | 'gameover';

interface GameState {
  phase: GamePhase;
  cells: AppleCellData[];
  cols: number;
  rows: number;
  score: number;
  highScore: number;
  isNewHighScore: boolean;
  timeLeft: number;
  roundEndAt: number | null;
  lightColors: boolean;
  hapticsEnabled: boolean;
  bgmEnabled: boolean;
  orientationMode: OrientationMode;
  themeMode: ThemeMode;
  leaderboard: LeaderboardEntry[];
  playerName: string;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  startGame: (now?: number) => void;
  resetGame: (now?: number) => void;
  commitSelection: (selectedIds: string[], now?: number) => boolean;
  syncTimer: (now?: number) => void;
  toggleLightColors: () => void;
  toggleHaptics: () => void;
  toggleBgm: () => void;
  toggleThemeMode: (currentlyDark: boolean) => void;
  setOrientationMode: (mode: OrientationMode) => void;
  submitScore: (name?: string) => Promise<'live' | 'local' | 'error'>;
  refreshLeaderboard: () => Promise<void>;
}

function getDimensions(mode: OrientationMode): { cols: number; rows: number } {
  return mode === 'landscape'
    ? { cols: LANDSCAPE_COLS, rows: LANDSCAPE_ROWS }
    : { cols: PORTRAIT_COLS, rows: PORTRAIT_ROWS };
}

export const useGameStore = create<GameState>((set, get) => ({
  phase: 'title',
  cells: generateBoard(LANDSCAPE_COLS, LANDSCAPE_ROWS),
  cols: LANDSCAPE_COLS,
  rows: LANDSCAPE_ROWS,
  score: 0,
  highScore: 0,
  isNewHighScore: false,
  timeLeft: GAME_DURATION_SECONDS,
  roundEndAt: null,
  lightColors: false,
  hapticsEnabled: true,
  bgmEnabled: true,
  orientationMode: 'landscape',
  themeMode: 'system',
  leaderboard: [],
  playerName: 'Ren',
  hydrated: false,

  hydrate: async () => {
    const [settings, leaderboard] = await Promise.all([
      loadSettings(),
      loadLeaderboard(),
    ]);
    const current = get();
    const mergedHighScore = Math.max(current.highScore, settings.highScore);

    if (current.phase !== 'title') {
      set({
        highScore: mergedHighScore,
        leaderboard,
        hydrated: true,
      });
      return;
    }

    const effectiveOrientation =
      Platform.OS === 'web' ? get().orientationMode : settings.orientationMode;
    const { cols, rows } = getDimensions(effectiveOrientation);
    set({
      highScore: mergedHighScore,
      lightColors: settings.lightColors,
      hapticsEnabled: settings.hapticsEnabled,
      bgmEnabled: settings.bgmEnabled,
      orientationMode: effectiveOrientation,
      themeMode: settings.themeMode,
      leaderboard,
      cols,
      rows,
      cells: generateBoard(LANDSCAPE_COLS, LANDSCAPE_ROWS),
      hydrated: true,
    });
  },

  startGame: (now = Date.now()) => {
    const { cols, rows } = get();
    set({
      phase: 'playing',
      cells: generateBoard(LANDSCAPE_COLS, LANDSCAPE_ROWS),
      score: 0,
      isNewHighScore: false,
      timeLeft: GAME_DURATION_SECONDS,
      roundEndAt: now + GAME_DURATION_SECONDS * 1000,
    });
  },

  resetGame: (now = Date.now()) => {
    const { cols, rows } = get();
    set({
      phase: 'playing',
      cells: generateBoard(LANDSCAPE_COLS, LANDSCAPE_ROWS),
      score: 0,
      isNewHighScore: false,
      timeLeft: GAME_DURATION_SECONDS,
      roundEndAt: now + GAME_DURATION_SECONDS * 1000,
    });
  },

  commitSelection: (selectedIds: string[], now = Date.now()) => {
    const { phase, cells, score, highScore, roundEndAt } = get();
    if (phase !== 'playing' || selectedIds.length === 0) return false;
    if (roundEndAt !== null && now >= roundEndAt) {
      set({ timeLeft: 0, phase: 'gameover', roundEndAt: null });
      return false;
    }

    const evaluation = evaluateSelection(cells, selectedIds);
    if (!evaluation.isValid) return false;

    const { cells: nextCells, pointsEarned } = clearCells(cells, selectedIds);
    if (pointsEarned === 0) return false;

    const nextScore = score + pointsEarned;
    const beatHighScore = nextScore > highScore;
    const nextHighScore = Math.max(highScore, nextScore);
    if (beatHighScore) {
      void saveHighScore(nextHighScore);
    }

    set({
      cells: nextCells,
      score: nextScore,
      highScore: nextHighScore,
      isNewHighScore: get().isNewHighScore || beatHighScore,
    });
    return true;
  },

  syncTimer: (now = Date.now()) => {
    const { phase, roundEndAt, timeLeft } = get();
    if (phase !== 'playing' || roundEndAt === null) return;
    if (now >= roundEndAt) {
      set({ timeLeft: 0, phase: 'gameover', roundEndAt: null });
      return;
    }
    const remaining = Math.max(0, Math.ceil((roundEndAt - now) / 1000));
    if (remaining !== timeLeft) {
      set({ timeLeft: remaining });
    }
  },

  toggleLightColors: () => {
    const next = !get().lightColors;
    set({ lightColors: next });
    void saveLightColors(next);
  },

  toggleHaptics: () => {
    const next = !get().hapticsEnabled;
    set({ hapticsEnabled: next });
    void saveHapticsEnabled(next);
  },

  toggleBgm: () => {
    const next = !get().bgmEnabled;
    set({ bgmEnabled: next });
    void saveBgmEnabled(next);
  },

  toggleThemeMode: (currentlyDark: boolean) => {
    const next: ThemeMode = currentlyDark ? 'light' : 'dark';
    set({ themeMode: next });
    void saveThemeMode(next);
  },

  setOrientationMode: (mode: OrientationMode) => {
    const { orientationMode } = get();
    if (orientationMode === mode) return;
    const { cols, rows } = getDimensions(mode);
    set({
      orientationMode: mode,
      cols,
      rows,
    });
    void saveOrientationMode(mode);
  },

  submitScore: async (name?: string) => {
    const { score, leaderboard, playerName } = get();
    if (score <= 0) return 'error';
    const cleanName = (name ?? playerName).trim() || 'Ren';
    const entry: LeaderboardEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: cleanName,
      score,
      date: new Date().toISOString().slice(0, 10),
    };
    const next = [...leaderboard, entry]
      .sort((a, b) => b.score - a.score)
      .slice(0, 20);
    set({ leaderboard: next, playerName: cleanName });
    void saveLeaderboard(next);

    const liveEntries = await postLiveScore(cleanName, score);
    if (liveEntries) {
      set({ leaderboard: liveEntries });
      void saveLeaderboard(liveEntries);
      return 'live';
    }
    return 'local';
  },

  refreshLeaderboard: async () => {
    const liveEntries = await fetchLiveLeaderboard();
    if (liveEntries) {
      set({ leaderboard: liveEntries });
      void saveLeaderboard(liveEntries);
    }
  },
}));
