/// <reference types="jest" />
import { GAME_DURATION_SECONDS } from '../../domain/fruitBox';
import { useGameStore } from '../gameStore';

jest.mock('@react-native-async-storage/async-storage', () => ({
  multiGet: jest.fn(async () => [
    ['fruitbox:highScore', '10'],
    ['fruitbox:lightColors', 'false'],
    ['fruitbox:hapticsEnabled', 'true'],
    ['fruitbox:orientationMode', 'portrait'],
    ['fruitbox:bgmEnabled', 'true'],
  ]),
  setItem: jest.fn(async () => undefined),
}));

describe('useGameStore', () => {
  beforeEach(() => {
    useGameStore.setState({
      phase: 'title',
      score: 0,
      highScore: 0,
      isNewHighScore: false,
      timeLeft: GAME_DURATION_SECONDS,
      roundEndAt: null,
      hydrated: false,
    });
  });

  it('enforces authoritative elapsed-time deadline and rejects post-deadline scoring', () => {
    const t0 = 1_000_000;
    useGameStore.getState().startGame(t0);

    // 60 seconds elapsed
    useGameStore.getState().syncTimer(t0 + 60_000);
    expect(useGameStore.getState().timeLeft).toBe(60);
    expect(useGameStore.getState().phase).toBe('playing');

    // Backgrounded past 120s deadline
    const cells = useGameStore.getState().cells;
    cells[0] = { ...cells[0], value: 4, cleared: false };
    cells[1] = { ...cells[1], value: 6, cleared: false };
    useGameStore.setState({ cells });

    const scoredAfterDeadline = useGameStore
      .getState()
      .commitSelection([cells[0].id, cells[1].id], t0 + 120_000);
    expect(scoredAfterDeadline).toBe(false);
    expect(useGameStore.getState().phase).toBe('gameover');
    expect(useGameStore.getState().timeLeft).toBe(0);
  });

  it('does not mark tying an existing high score as a new high score', () => {
    const t0 = 2_000_000;
    useGameStore.setState({ highScore: 2 });
    useGameStore.getState().startGame(t0);

    const cells = useGameStore.getState().cells;
    cells[0] = { ...cells[0], value: 3, cleared: false };
    cells[1] = { ...cells[1], value: 7, cleared: false };
    useGameStore.setState({ cells });

    const ok = useGameStore.getState().commitSelection([cells[0].id, cells[1].id], t0 + 1000);
    expect(ok).toBe(true);
    expect(useGameStore.getState().score).toBe(2);
    expect(useGameStore.getState().highScore).toBe(2);
    expect(useGameStore.getState().isNewHighScore).toBe(false);
  });

  it('prevents async hydrate() from overwriting an active game', async () => {
    const t0 = 3_000_000;
    useGameStore.getState().startGame(t0);
    const activeCells = useGameStore.getState().cells;

    await useGameStore.getState().hydrate();
    expect(useGameStore.getState().phase).toBe('playing');
    expect(useGameStore.getState().cells).toBe(activeCells);
    expect(useGameStore.getState().highScore).toBe(10);
  });
});

describe('useGameStore orientation switching', () => {
  it('clears apples via commitSelection and preserves canonical state across repeated rotations', () => {
    useGameStore.getState().startGame();
    const cells = useGameStore.getState().cells;
    expect(cells).toHaveLength(170);

    // Find any valid pair summing to 10 and commit it
    let pairIds: string[] = [];
    for (let i = 0; i < cells.length && pairIds.length === 0; i++) {
      for (let k = i + 1; k < cells.length; k++) {
        if (cells[i].value + cells[k].value === 10) {
          pairIds = [cells[i].id, cells[k].id];
          break;
        }
      }
    }
    expect(pairIds).toHaveLength(2);
    expect(useGameStore.getState().commitSelection(pairIds)).toBe(true);

    const afterClear = useGameStore.getState();
    expect(afterClear.score).toBe(2);
    const savedEnd = afterClear.timeLeft;
    const snapshot = afterClear.cells.map((c) => ({
      id: c.id,
      row: c.row,
      col: c.col,
      value: c.value,
      cleared: c.cleared,
    }));

    for (const [mode, expectedCols, expectedRows] of [
      ['portrait', 10, 17],
      ['landscape', 17, 10],
      ['portrait', 10, 17],
    ] as const) {
      useGameStore.getState().setOrientationMode(mode);
      const st = useGameStore.getState();
      expect(st.cols).toBe(expectedCols);
      expect(st.rows).toBe(expectedRows);
      expect(st.score).toBe(2);
      expect(st.timeLeft).toBe(savedEnd);
      expect(
        st.cells.map((c) => ({ id: c.id, row: c.row, col: c.col, value: c.value, cleared: c.cleared }))
      ).toEqual(snapshot);
    }
  });
});
