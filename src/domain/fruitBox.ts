export const PORTRAIT_COLS = 10;
export const PORTRAIT_ROWS = 17;
export const LANDSCAPE_COLS = 17;
export const LANDSCAPE_ROWS = 10;
export const GAME_DURATION_SECONDS = 120;
export const TARGET_SUM = 10;

export type OrientationMode = 'portrait' | 'landscape';

export interface AppleCellData {
  id: string;
  row: number;
  col: number;
  value: number;
  cleared: boolean;
}

export interface SelectionRect {
  startX: number;
  startY: number;
  endX: number;
  endY: number;
}

export interface BoardLayout {
  cellSize: number;
  offsetX: number;
  offsetY: number;
}

export interface SelectionEvaluation {
  sum: number;
  count: number;
  isValid: boolean;
}

/**
 * Generates a Fruit Box board exactly the way the original gamesaien.com
 * Fruit Box does (verified from its game script):
 *  - every apple is an independent uniform roll of 1–9,
 *  - the final apple is set to `10 - (sum % 10)` so the board total is a
 *    multiple of 10,
 *  - if that would make the final apple a 10, the whole board is re-rolled.
 *
 * Nothing guarantees how many combinations exist or that the board can be
 * fully cleared — that comes purely from the randomness, as in the original.
 */
export function generateBoard(
  cols: number,
  rows: number,
  rng: () => number = Math.random
): AppleCellData[] {
  const total = cols * rows;
  let values: number[] = [];

  while (true) {
    values = [];
    let sum = 0;
    for (let i = 0; i < total - 1; i++) {
      const val = Math.floor(rng() * 9) + 1;
      values.push(val);
      sum += val;
    }
    if (total < 2) {
      values.push(Math.floor(rng() * 9) + 1);
      break;
    }
    const last = TARGET_SUM - (sum % TARGET_SUM);
    if (last !== TARGET_SUM) {
      values.push(last);
      break;
    }
  }

  const cells: AppleCellData[] = [];
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const idx = r * cols + c;
      cells.push({
        id: `${r}-${c}`,
        row: r,
        col: c,
        value: values[idx],
        cleared: false,
      });
    }
  }

  return cells;
}

/**
 * Transposes a board between portrait (10×17) and landscape (17×10)
 * while preserving each apple's value and cleared state.
 */
export function transposeBoard(
  cells: AppleCellData[],
  targetCols: number,
  targetRows: number
): AppleCellData[] {
  const transposed = cells.map((cell) => {
    const newRow = cell.col;
    const newCol = cell.row;
    return {
      id: `${newRow}-${newCol}`,
      row: newRow,
      col: newCol,
      value: cell.value,
      cleared: cell.cleared,
    };
  });

  transposed.sort((a, b) => a.row * targetCols + a.col - (b.row * targetCols + b.col));
  return transposed.slice(0, targetCols * targetRows);
}

/**
 * Maps a canonical 17×10 apple's coordinates to its display (row, col)
 * for the given orientation without mutating the cell.
 */
export function getDisplayPosition(
  cell: Pick<AppleCellData, 'row' | 'col'>,
  orientation: OrientationMode
): { row: number; col: number } {
  return orientation === 'portrait'
    ? { row: cell.col, col: cell.row }
    : { row: cell.row, col: cell.col };
}

/**
 * Returns the IDs of all non-cleared cells whose centers fall inside
 * the normalized drag selection rectangle.
 */
export function getSelectedCellIds(
  cells: AppleCellData[],
  rect: SelectionRect,
  layout: BoardLayout,
  orientation: OrientationMode = 'landscape'
): string[] {
  const minX = Math.min(rect.startX, rect.endX);
  const maxX = Math.max(rect.startX, rect.endX);
  const minY = Math.min(rect.startY, rect.endY);
  const maxY = Math.max(rect.startY, rect.endY);

  const selected: string[] = [];
  const half = layout.cellSize / 2;

  for (const cell of cells) {
    if (cell.cleared) continue;
    const pos = getDisplayPosition(cell, orientation);
    const centerX = layout.offsetX + pos.col * layout.cellSize + half;
    const centerY = layout.offsetY + pos.row * layout.cellSize + half;

    if (centerX >= minX && centerX <= maxX && centerY >= minY && centerY <= maxY) {
      selected.push(cell.id);
    }
  }

  return selected;
}

/**
 * Evaluates whether the selected apples sum to 10 (with at least 2 apples).
 */
export function evaluateSelection(
  cells: AppleCellData[],
  selectedIds: string[]
): SelectionEvaluation {
  if (selectedIds.length === 0) {
    return { sum: 0, count: 0, isValid: false };
  }

  const idSet = new Set(selectedIds);
  let sum = 0;
  let count = 0;

  for (const cell of cells) {
    if (!cell.cleared && idSet.has(cell.id)) {
      sum += cell.value;
      count += 1;
    }
  }

  return {
    sum,
    count,
    isValid: sum === TARGET_SUM && count >= 2,
  };
}

/**
 * Marks the selected cells as cleared and returns the updated board + points earned.
 */
export function clearCells(
  cells: AppleCellData[],
  selectedIds: string[]
): { cells: AppleCellData[]; pointsEarned: number } {
  const idSet = new Set(selectedIds);
  let pointsEarned = 0;

  const nextCells = cells.map((cell) => {
    if (!cell.cleared && idSet.has(cell.id)) {
      pointsEarned += 1;
      return { ...cell, cleared: true };
    }
    return cell;
  });

  return { cells: nextCells, pointsEarned };
}
