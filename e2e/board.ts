import { expect, type CDPSession, type Page, type TestInfo } from '@playwright/test';

export const VIEWPORTS = [
  { name: 'portrait-375x667', width: 375, height: 667 },
  { name: 'landscape-667x375', width: 667, height: 375 },
  { name: 'portrait-390x844', width: 390, height: 844 },
  { name: 'landscape-844x390', width: 844, height: 390 },
  { name: 'landscape-568x320', width: 568, height: 320 },
] as const;

export type Viewport = (typeof VIEWPORTS)[number];

/** A cell as the browser actually rendered it. `row`/`col` are DISPLAY
 *  positions derived from on-screen coordinates, never from DOM order. */
export interface RenderedCell {
  id: string;
  canonicalRow: number;
  canonicalCol: number;
  value: number;
  cleared: boolean;
  selected: boolean;
  x: number;
  y: number;
  size: number;
  row: number;
  col: number;
}

export interface Board {
  cells: RenderedCell[];
  rows: number;
  cols: number;
  cellSize: number;
  at(row: number, col: number): RenderedCell;
}

export interface CellRect {
  r1: number;
  c1: number;
  r2: number;
  c2: number;
  ids: string[];
  sum: number;
  count: number;
  clearedInside: number;
}

/** Seeded Math.random so every run plays the same boards. The app's own
 *  generateBoard algorithm is untouched; only its entropy source is fixed. */
export async function seedRandom(page: Page, seed: number): Promise<void> {
  await page.addInitScript((s: number) => {
    let a = s >>> 0;
    Math.random = () => {
      a = (a + 0x6d2b79f5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }, seed);
}

export async function startGame(page: Page, seed = 1234): Promise<void> {
  await seedRandom(page, seed);
  await page.goto('/');
  const play = page.getByTestId('play-button');
  await expect(play).toBeVisible();
  await play.click();
  await expect(play).toBeHidden();
  await expect(page.locator('[data-testid^="apple-"][data-testid*="-"]').first()).toBeVisible();
  await expect(score(page)).toHaveText('0');
  const portrait = page.viewportSize()!.height > page.viewportSize()!.width;
  await waitForSettledBoard(page, portrait ? 17 : 10);
}

export function score(page: Page) {
  return page.getByTestId('score-value');
}

export async function nextFrames(page: Page, n = 2): Promise<void> {
  await page.evaluate(
    (count) =>
      new Promise<void>((resolve) => {
        const step = (left: number) =>
          left <= 0 ? resolve() : requestAnimationFrame(() => step(left - 1));
        step(count);
      }),
    n
  );
}

export async function readBoard(page: Page): Promise<Board> {
  const raw = await page.evaluate(() => {
    const out: {
      id: string;
      value: number;
      cleared: boolean;
      selected: boolean;
      x: number;
      y: number;
      size: number;
    }[] = [];
    document.querySelectorAll<HTMLElement>('[data-testid^="apple-"]').forEach((node) => {
      const id = node.dataset.testid!.slice('apple-'.length);
      if (!/^\d+-\d+$/.test(id)) return;
      const r = node.getBoundingClientRect();
      const cleared = !!node.querySelector('[data-testid="apple-cleared"]');
      const selected = !!node.querySelector('[data-testid="apple-selected"]');
      out.push({
        id,
        value: cleared ? 0 : Number((node.textContent ?? '').trim()),
        cleared,
        selected,
        x: r.left,
        y: r.top,
        size: r.width,
      });
    });
    return out;
  });

  expect(raw.length).toBe(170);
  const size = raw[0].size;
  const minX = Math.min(...raw.map((c) => c.x));
  const minY = Math.min(...raw.map((c) => c.y));
  const cells: RenderedCell[] = raw.map((c) => {
    const [canonicalRow, canonicalCol] = c.id.split('-').map(Number);
    return {
      ...c,
      canonicalRow,
      canonicalCol,
      row: Math.round((c.y - minY) / size),
      col: Math.round((c.x - minX) / size),
    };
  });
  const rows = Math.max(...cells.map((c) => c.row)) + 1;
  const cols = Math.max(...cells.map((c) => c.col)) + 1;
  const grid = new Map(cells.map((c) => [`${c.row}:${c.col}`, c]));
  expect(grid.size).toBe(170);
  return {
    cells,
    rows,
    cols,
    cellSize: size,
    at(row, col) {
      const cell = grid.get(`${row}:${col}`);
      if (!cell) throw new Error(`no rendered cell at ${row}:${col}`);
      return cell;
    },
  };
}

export function allRects(board: Board): CellRect[] {
  const rects: CellRect[] = [];
  for (let r1 = 0; r1 < board.rows; r1++)
    for (let r2 = r1; r2 < board.rows; r2++)
      for (let c1 = 0; c1 < board.cols; c1++)
        for (let c2 = c1; c2 < board.cols; c2++) {
          const ids: string[] = [];
          let sum = 0;
          let clearedInside = 0;
          for (let r = r1; r <= r2; r++)
            for (let c = c1; c <= c2; c++) {
              const cell = board.at(r, c);
              if (cell.cleared) clearedInside++;
              else {
                ids.push(cell.id);
                sum += cell.value;
              }
            }
          rects.push({ r1, c1, r2, c2, ids, sum, count: ids.length, clearedInside });
        }
  return rects;
}

const area = (r: CellRect) => (r.r2 - r.r1 + 1) * (r.c2 - r.c1 + 1);

export function findValidRect(
  board: Board,
  filter: (r: CellRect) => boolean = () => true
): CellRect | undefined {
  return allRects(board)
    .filter((r) => r.sum === 10 && r.count >= 2 && filter(r))
    .sort((a, b) => area(a) - area(b))[0];
}

export function findInvalidRect(board: Board): CellRect {
  const rect = allRects(board)
    .filter((r) => r.count >= 2 && r.sum !== 10 && r.sum < 30)
    .sort((a, b) => area(a) - area(b))[0];
  if (!rect) throw new Error('board has no invalid multi-apple rectangle');
  return rect;
}

/** Client-space start/end points whose rectangle encloses exactly the
 *  centers of the cells in `rect`, taken from rendered cell boxes. */
export function dragPoints(board: Board, rect: CellRect) {
  const a = board.at(rect.r1, rect.c1);
  const b = board.at(rect.r2, rect.c2);
  return {
    start: { x: a.x + a.size * 0.2, y: a.y + a.size * 0.2 },
    end: { x: b.x + b.size * 0.8, y: b.y + b.size * 0.8 },
  };
}

type Point = { x: number; y: number };

export interface DragDriver {
  readonly name: string;
  down(p: Point): Promise<void>;
  move(p: Point): Promise<void>;
  up(p: Point): Promise<void>;
  cancel(p: Point): Promise<void>;
}

/** Real (trusted) mouse input through the browser's input pipeline. */
export function mouseDriver(page: Page): DragDriver {
  return {
    name: 'mouse',
    async down(p) {
      await page.mouse.move(p.x, p.y);
      await page.mouse.down();
    },
    async move(p) {
      await page.mouse.move(p.x, p.y, { steps: 6 });
    },
    async up(p) {
      await page.mouse.move(p.x, p.y);
      await page.mouse.up();
    },
    async cancel() {
      throw new Error('mouse input cannot be cancelled');
    },
  };
}

/** Real (trusted) touch input via the Chromium DevTools protocol. */
export async function cdpTouchDriver(page: Page): Promise<DragDriver> {
  const cdp: CDPSession = await page.context().newCDPSession(page);
  const send = (type: string, points: Point[]) =>
    cdp.send('Input.dispatchTouchEvent', {
      type: type as 'touchStart',
      touchPoints: points.map((p) => ({ x: p.x, y: p.y, id: 1 })),
    });
  return {
    name: 'cdp-touch',
    async down(p) {
      await send('touchStart', [p]);
    },
    async move(p) {
      await send('touchMove', [p]);
    },
    async up() {
      await send('touchEnd', []);
    },
    async cancel() {
      await send('touchCancel', []);
    },
  };
}

/** Synthetic PointerEvents dispatched at the board. Works in every engine
 *  (including WebKit, where Playwright has no touch-drag primitive) and is
 *  the only way to script pointercancel / overlapping pointers portably. */
export function syntheticPointer(
  page: Page,
  pointerId: number,
  opts: { isPrimary?: boolean; pointerType?: 'touch' | 'mouse' | 'pen' } = {}
): DragDriver {
  const fire = (type: string, p: Point) =>
    page.evaluate(
      ({ type, p, pointerId, isPrimary, pointerType }) => {
        const board = document.querySelector('[data-testid="game-board"]')!;
        board.dispatchEvent(
          new PointerEvent(type, {
            pointerId,
            pointerType,
            isPrimary,
            clientX: p.x,
            clientY: p.y,
            bubbles: true,
            cancelable: true,
            buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1,
          })
        );
      },
      {
        type,
        p,
        pointerId,
        isPrimary: opts.isPrimary ?? true,
        pointerType: opts.pointerType ?? 'touch',
      }
    );
  return {
    name: `synthetic-pointer#${pointerId}`,
    down: (p) => fire('pointerdown', p),
    move: (p) => fire('pointermove', p),
    up: (p) => fire('pointerup', p),
    cancel: (p) => fire('pointercancel', p),
  };
}

/** The most realistic driver each project can offer. */
export async function primaryDriver(page: Page, testInfo: TestInfo): Promise<DragDriver> {
  const project = testInfo.project.name;
  if (project === 'chromium-mobile') return cdpTouchDriver(page);
  if (project === 'webkit-mobile') return syntheticPointer(page, 11);
  return mouseDriver(page);
}

export async function drag(page: Page, driver: DragDriver, from: Point, to: Point) {
  await driver.down(from);
  await driver.move({ x: (from.x + to.x) / 2, y: (from.y + to.y) / 2 });
  await driver.move(to);
  await nextFrames(page);
}

export async function selectedIds(page: Page): Promise<string[]> {
  const board = await readBoard(page);
  return board.cells
    .filter((c) => c.selected)
    .map((c) => c.id)
    .sort();
}

export async function clearedIds(page: Page): Promise<string[]> {
  const board = await readBoard(page);
  return board.cells
    .filter((c) => c.cleared)
    .map((c) => c.id)
    .sort();
}

/** Drags a full valid rectangle with `driver` and checks highlight + clear. */
export async function clearRect(page: Page, driver: DragDriver, rect: CellRect) {
  const board = await readBoard(page);
  const before = Number(await score(page).textContent());
  const { start, end } = dragPoints(board, rect);
  await drag(page, driver, start, end);
  expect(await selectedIds(page)).toEqual([...rect.ids].sort());
  await driver.up(end);
  await expect(score(page)).toHaveText(String(before + rect.count));
  await expect
    .poll(async () => {
      const cleared = new Set(await clearedIds(page));
      return rect.ids.every((id) => cleared.has(id));
    })
    .toBe(true);
  expect(await selectedIds(page)).toEqual([]);
}

/** Waits until the rendered grid has `rows` rows, fits inside the board
 *  container, and holds still across frames (layout fully settled). */
export async function waitForSettledBoard(page: Page, rows: number): Promise<void> {
  let last = '';
  await expect
    .poll(
      async () => {
        await nextFrames(page, 2);
        const board = await readBoard(page);
        const box = (await page.getByTestId('game-board').boundingBox())!;
        const first = board.at(0, 0);
        const last_ = board.at(board.rows - 1, board.cols - 1);
        const fits =
          first.x >= box.x - 0.5 &&
          first.y >= box.y - 0.5 &&
          last_.x + last_.size <= box.x + box.width + 0.5 &&
          last_.y + last_.size <= box.y + box.height + 0.5;
        const sig = `${board.rows}:${board.cellSize}:${first.x}:${first.y}`;
        const stable = sig === last;
        last = sig;
        if (process.env.E2E_DEBUG) console.log('[settle]', sig, fits, JSON.stringify(box), last_.y + last_.size);
        return board.rows === rows && fits && stable;
      },
      { intervals: [50, 100, 200], timeout: 15_000 }
    )
    .toBe(true);
}
