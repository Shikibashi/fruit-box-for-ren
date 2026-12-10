/// <reference types="jest" />
import {
  LANDSCAPE_COLS,
  LANDSCAPE_ROWS,
  PORTRAIT_COLS,
  PORTRAIT_ROWS,
  clearCells,
  evaluateSelection,
  generateBoard,
  getSelectedCellIds,
  transposeBoard,
} from '../fruitBox';

describe('fruitBox domain', () => {
  it('generates 170 cells with values 1-9 and total sum divisible by 10', () => {
    for (let run = 0; run < 20; run++) {
      const cells = generateBoard(PORTRAIT_COLS, PORTRAIT_ROWS);
      expect(cells).toHaveLength(170);

      let sum = 0;
      for (const cell of cells) {
        expect(cell.value).toBeGreaterThanOrEqual(1);
        expect(cell.value).toBeLessThanOrEqual(9);
        expect(cell.cleared).toBe(false);
        sum += cell.value;
      }
      expect(sum % 10).toBe(0);
    }
  });

  it('supports deterministic RNG injection for reproducible boards', () => {
    const seq = [0.1, 0.5, 0.9, 0.2, 0.7];
    let idx = 0;
    const rng = () => seq[idx++ % seq.length];
    const boardA = generateBoard(PORTRAIT_COLS, PORTRAIT_ROWS, rng);
    idx = 0;
    const boardB = generateBoard(PORTRAIT_COLS, PORTRAIT_ROWS, rng);
    expect(boardA).toEqual(boardB);
  });

  it('round-trips orientation transposition 10x17 -> 17x10 -> 10x17', () => {
    const portrait = generateBoard(PORTRAIT_COLS, PORTRAIT_ROWS);
    portrait[0].cleared = true;
    portrait[19].cleared = true;

    const landscape = transposeBoard(portrait, LANDSCAPE_COLS, LANDSCAPE_ROWS);
    expect(landscape).toHaveLength(170);

    const roundTrip = transposeBoard(landscape, PORTRAIT_COLS, PORTRAIT_ROWS);
    expect(roundTrip).toEqual(portrait);
  });

  it('selects cells identically in all four drag directions', () => {
    const cells = generateBoard(4, 4);
    const layout = { cellSize: 40, offsetX: 10, offsetY: 20 };

    const tlToBr = getSelectedCellIds(cells, { startX: 25, startY: 35, endX: 75, endY: 85 }, layout, 'landscape');
    const brToTl = getSelectedCellIds(cells, { startX: 75, startY: 85, endX: 25, endY: 35 }, layout, 'landscape');
    const trToBl = getSelectedCellIds(cells, { startX: 75, startY: 35, endX: 25, endY: 85 }, layout, 'landscape');
    const blToTr = getSelectedCellIds(cells, { startX: 25, startY: 85, endX: 75, endY: 35 }, layout, 'landscape');

    expect(tlToBr).toEqual(['0-0', '0-1', '1-0', '1-1']);
    expect(brToTl).toEqual(tlToBr);
    expect(trToBl).toEqual(tlToBr);
    expect(blToTr).toEqual(tlToBr);
  });

  it('ignores cleared cells inside selection rectangles and handles corner boundaries', () => {
    const cells = generateBoard(4, 4);
    cells[0].cleared = true; // (0,0) cleared

    const layout = { cellSize: 40, offsetX: 0, offsetY: 0 };
    // Exact center of (0,0) is (20,20), (1,1) is (60,60)
    const selected = getSelectedCellIds(cells, { startX: 20, startY: 20, endX: 60, endY: 60 }, layout, 'landscape');
    expect(selected).toEqual(['0-1', '1-0', '1-1']);
  });

  it('validates selection sums to 10 with at least 2 apples and deduplicates IDs', () => {
    const cells = [
      { id: '0-0', row: 0, col: 0, value: 3, cleared: false },
      { id: '0-1', row: 0, col: 1, value: 7, cleared: false },
      { id: '0-2', row: 0, col: 2, value: 5, cleared: false },
    ];

    expect(evaluateSelection(cells, ['0-0', '0-1'])).toEqual({
      sum: 10,
      count: 2,
      isValid: true,
    });

    // Duplicate IDs should not double-count
    expect(evaluateSelection(cells, ['0-2', '0-2'])).toEqual({
      sum: 5,
      count: 1,
      isValid: false,
    });

    expect(evaluateSelection(cells, ['0-0', '0-2'])).toEqual({
      sum: 8,
      count: 2,
      isValid: false,
    });

    expect(evaluateSelection(cells, [])).toEqual({
      sum: 0,
      count: 0,
      isValid: false,
    });
  });

  it('clears all 170 apples in a full board clear and awards 170 points', () => {
    const cells = generateBoard(PORTRAIT_COLS, PORTRAIT_ROWS);
    const allIds = cells.map((c) => c.id);
    const result = clearCells(cells, allIds);
    expect(result.pointsEarned).toBe(170);
    expect(result.cells.every((c) => c.cleared)).toBe(true);
  });
});

describe('getDisplayPosition & getSelectedCellIds orientation equivalence', () => {
  function assertAllRectanglesEquivalent(cells: ReturnType<typeof generateBoard>) {
    const cellSize = 20;
    const layout = { cellSize, offsetX: 0, offsetY: 0 };
    let rectCount = 0;

    for (let r1 = 0; r1 < LANDSCAPE_ROWS; r1++) {
      for (let r2 = r1; r2 < LANDSCAPE_ROWS; r2++) {
        for (let c1 = 0; c1 < LANDSCAPE_COLS; c1++) {
          for (let c2 = c1; c2 < LANDSCAPE_COLS; c2++) {
            rectCount++;
            const landscapeIds = getSelectedCellIds(
              cells,
              {
                startX: c1 * cellSize + 5,
                startY: r1 * cellSize + 5,
                endX: (c2 + 1) * cellSize - 5,
                endY: (r2 + 1) * cellSize - 5,
              },
              layout,
              'landscape'
            );
            const portraitIds = getSelectedCellIds(
              cells,
              {
                startX: r1 * cellSize + 5,
                startY: c1 * cellSize + 5,
                endX: (r2 + 1) * cellSize - 5,
                endY: (c2 + 1) * cellSize - 5,
              },
              layout,
              'portrait'
            );
            expect(portraitIds).toEqual(landscapeIds);

            const evalL = evaluateSelection(cells, landscapeIds);
            const evalP = evaluateSelection(cells, portraitIds);
            expect(evalP).toEqual(evalL);

            const clearL = clearCells(cells, landscapeIds);
            const clearP = clearCells(cells, portraitIds);
            expect(clearP.pointsEarned).toBe(clearL.pointsEarned);
          }
        }
      }
    }
    expect(rectCount).toBe(8415);
  }

  it('exhaustively preserves all 8,415 rectangular regions, sums, validity, and scoring', () => {
    let seed = 42;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const cells = generateBoard(LANDSCAPE_COLS, LANDSCAPE_ROWS, rng);
    assertAllRectanglesEquivalent(cells);
  });

  it('exhaustively preserves all 8,415 rectangular regions on a partially cleared board', () => {
    let seed = 1337;
    const rng = () => {
      seed = (seed * 1664525 + 1013904223) % 4294967296;
      return seed / 4294967296;
    };
    const cells = generateBoard(LANDSCAPE_COLS, LANDSCAPE_ROWS, rng).map((c, idx) =>
      idx % 3 === 0 ? { ...c, cleared: true } : c
    );
    assertAllRectanglesEquivalent(cells);
  });
});
