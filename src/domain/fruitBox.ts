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
 * Generates a Fruit Box board of `cols * rows` apples with values 1–9,
 * ensuring the total sum of all apples is divisible by 10.
 */
export function generateBoard(
  cols: number,
  rows: number,
  rng: () => number = Math.random
): AppleCellData[] {
  const total = cols * rows;
  const values: number[] = [];
  let sum = 0;

  for (let i = 0; i < total; i++) {
    const val = Math.floor(rng() * 9) + 1;
    values.push(val);
    sum += val;
  }

  const remainder = sum % TARGET_SUM;
  if (remainder !== 0 && total >= 2) {
    const lastIdx = total - 1;
    const prevIdx = total - 2;
    let lastVal = values[lastIdx];

    if (lastVal === remainder) {
      // Shift previous cell by ±1 so lastVal !== remainder
      if (values[prevIdx] < 9) {
        values[prevIdx] += 1;
        sum += 1;
      } else {
        values[prevIdx] -= 1;
        sum -= 1;
      }
    }

    const newRemainder = sum % TARGET_SUM;
    if (newRemainder !== 0) {
      if (lastVal > newRemainder) {
        lastVal -= newRemainder;
      } else {
        lastVal += TARGET_SUM - newRemainder;
      }
      values[lastIdx] = lastVal;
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
 * Returns the IDs of all non-cleared cells whose centers fall inside
 * the normalized drag selection rectangle.
 */
export function getSelectedCellIds(
  cells: AppleCellData[],
  rect: SelectionRect,
  layout: BoardLayout
): string[] {
  const minX = Math.min(rect.startX, rect.endX);
  const maxX = Math.max(rect.startX, rect.endX);
  const minY = Math.min(rect.startY, rect.endY);
  const maxY = Math.max(rect.startY, rect.endY);

  const selected: string[] = [];
  const half = layout.cellSize / 2;

  for (const cell of cells) {
    if (cell.cleared) continue;
    const centerX = layout.offsetX + cell.col * layout.cellSize + half;
    const centerY = layout.offsetY + cell.row * layout.cellSize + half;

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
