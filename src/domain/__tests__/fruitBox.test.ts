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

  it('transposes 10x17 board to 17x10 preserving values and cleared state', () => {
    const portrait = generateBoard(PORTRAIT_COLS, PORTRAIT_ROWS);
    portrait[0].cleared = true;
    const landscape = transposeBoard(portrait, LANDSCAPE_COLS, LANDSCAPE_ROWS);

    expect(landscape).toHaveLength(170);
    const transposedFirst = landscape.find((c) => c.row === 0 && c.col === 0);
    expect(transposedFirst?.value).toBe(portrait[0].value);
    expect(transposedFirst?.cleared).toBe(true);
  });

  it('selects non-cleared cells whose centers fall inside the drag rectangle', () => {
    const cells = generateBoard(4, 4);
    cells[0].cleared = true; // (0,0) cleared

    const layout = { cellSize: 40, offsetX: 10, offsetY: 20 };
    // Rect covering (0,0), (0,1), (1,0), (1,1) centers:
    // (0,0) center = (30, 40), (1,1) center = (70, 80)
    const rect = { startX: 25, startY: 35, endX: 75, endY: 85 };

    const selected = getSelectedCellIds(cells, rect, layout);
    expect(selected).toEqual(['0-1', '1-0', '1-1']);
  });

  it('validates selection sums to 10 with at least 2 apples', () => {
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

  it('clears selected cells and returns points earned', () => {
    const cells = [
      { id: '0-0', row: 0, col: 0, value: 4, cleared: false },
      { id: '0-1', row: 0, col: 1, value: 6, cleared: false },
      { id: '0-2', row: 0, col: 2, value: 2, cleared: false },
    ];

    const result = clearCells(cells, ['0-0', '0-1']);
    expect(result.pointsEarned).toBe(2);
    expect(result.cells[0].cleared).toBe(true);
    expect(result.cells[1].cleared).toBe(true);
    expect(result.cells[2].cleared).toBe(false);
  });
});
