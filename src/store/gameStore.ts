import { create } from 'zustand';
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
  transposeBoard,
} from '../domain/fruitBox';
import {
  loadSettings,
  saveBgmEnabled,
  saveHapticsEnabled,
  saveHighScore,
  saveLightColors,
  saveOrientationMode,
} from '../data/storage';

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
  lightColors: boolean;
  hapticsEnabled: boolean;
  bgmEnabled: boolean;
  orientationMode: OrientationMode;
  hydrated: boolean;

  hydrate: () => Promise<void>;
  startGame: () => void;
  resetGame: () => void;
  commitSelection: (selectedIds: string[]) => boolean;
  tick: () => void;
  toggleLightColors: () => void;
  toggleHaptics: () => void;
  toggleBgm: () => void;
  setOrientationMode: (mode: OrientationMode) => void;
}

function getDimensions(mode: OrientationMode): { cols: number; rows: number } {
  return mode === 'landscape'
    ? { cols: LANDSCAPE_COLS, rows: LANDSCAPE_ROWS }
    : { cols: PORTRAIT_COLS, rows: PORTRAIT_ROWS };
}

export const useGameStore = create<GameState>((set, get) => ({
  phase: 'title',
  cells: generateBoard(PORTRAIT_COLS, PORTRAIT_ROWS),
  cols: PORTRAIT_COLS,
  rows: PORTRAIT_ROWS,
  score: 0,
  highScore: 0,
  isNewHighScore: false,
  timeLeft: GAME_DURATION_SECONDS,
  lightColors: false,
  hapticsEnabled: true,
  bgmEnabled: true,
  orientationMode: 'portrait',
  hydrated: false,

  hydrate: async () => {
    const settings = await loadSettings();
    const current = get();
    const mergedHighScore = Math.max(current.highScore, settings.highScore);

    if (current.phase !== 'title') {
      set({
        highScore: mergedHighScore,
        hydrated: true,
      });
      return;
    }

    const { cols, rows } = getDimensions(settings.orientationMode);
    set({
      highScore: mergedHighScore,
      lightColors: settings.lightColors,
      hapticsEnabled: settings.hapticsEnabled,
      bgmEnabled: settings.bgmEnabled,
      orientationMode: settings.orientationMode,
      cols,
      rows,
      cells: generateBoard(cols, rows),
      hydrated: true,
    });
  },

  startGame: () => {
    const { cols, rows } = get();
    set({
      phase: 'playing',
      cells: generateBoard(cols, rows),
      score: 0,
      isNewHighScore: false,
      timeLeft: GAME_DURATION_SECONDS,
    });
  },

  resetGame: () => {
    const { cols, rows } = get();
    set({
      phase: 'playing',
      cells: generateBoard(cols, rows),
      score: 0,
      isNewHighScore: false,
      timeLeft: GAME_DURATION_SECONDS,
    });
  },

  commitSelection: (selectedIds: string[]) => {
    const { phase, cells, score, highScore } = get();
    if (phase !== 'playing' || selectedIds.length === 0) return false;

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

  tick: () => {
    const { phase, timeLeft } = get();
    if (phase !== 'playing') return;
    if (timeLeft <= 1) {
      set({ timeLeft: 0, phase: 'gameover' });
    } else {
      set({ timeLeft: timeLeft - 1 });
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

  setOrientationMode: (mode: OrientationMode) => {
    const { orientationMode, cells } = get();
    if (orientationMode === mode) return;
    const { cols, rows } = getDimensions(mode);
    const transposed = transposeBoard(cells, cols, rows);
    set({
      orientationMode: mode,
      cols,
      rows,
      cells: transposed,
    });
    void saveOrientationMode(mode);
  },
}));
