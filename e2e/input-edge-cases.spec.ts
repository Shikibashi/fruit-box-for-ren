import { expect, test } from '@playwright/test';
import {
  clearRect,
  clearedIds,
  drag,
  dragPoints,
  findValidRect,
  nextFrames,
  primaryDriver,
  readBoard,
  score,
  selectedIds,
  startGame,
  syntheticPointer,
  waitForSettledBoard,
} from './board';

const SHAPES = [
  { name: 'portrait', width: 390, height: 844 },
  { name: 'landscape', width: 844, height: 390 },
] as const;

for (const vp of SHAPES) {
  test.describe(`input edge cases @ ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('pointercancel drops the selection without scoring', async ({ page }) => {
      await startGame(page, 404);
      const rect = findValidRect(await readBoard(page))!;
      const { start, end } = dragPoints(await readBoard(page), rect);
      const finger = syntheticPointer(page, 21);

      await drag(page, finger, start, end);
      expect(await selectedIds(page)).toEqual([...rect.ids].sort());
      await finger.cancel(end);
      await nextFrames(page);
      expect(await selectedIds(page)).toEqual([]);

      // A stray pointerup after the cancel must not commit anything.
      await finger.up(end);
      await expect(score(page)).toHaveText('0');
      expect(await clearedIds(page)).toEqual([]);

      // The board keeps working afterwards.
      await clearRect(page, syntheticPointer(page, 22), rect);
    });

    test('a second simultaneous touch cannot hijack the drag', async ({ page }) => {
      await startGame(page, 505);
      const board = await readBoard(page);
      const rect = findValidRect(board)!;
      const { start, end } = dragPoints(board, rect);
      const far = board.at(rect.r2 < board.rows - 2 ? board.rows - 1 : 0, board.cols - 1);
      const farPt = { x: far.x + far.size / 2, y: far.y + far.size / 2 };

      const first = syntheticPointer(page, 31, { isPrimary: true });
      const second = syntheticPointer(page, 32, { isPrimary: false });

      await first.down(start);
      await second.down(farPt);
      await second.move({ x: farPt.x - far.size * 3, y: farPt.y });
      await first.move(end);
      await nextFrames(page);
      expect(await selectedIds(page)).toEqual([...rect.ids].sort());

      await second.up(farPt);
      await nextFrames(page);
      expect(await selectedIds(page)).toEqual([...rect.ids].sort());
      await expect(score(page)).toHaveText('0');

      await first.up(end);
      await expect(score(page)).toHaveText(String(rect.count));
      expect(await clearedIds(page)).toEqual([...rect.ids].sort());
    });

    test('rotating mid-drag cancels, and play continues after rotation', async ({
      page,
    }, testInfo) => {
      await startGame(page, 606);
      const driver = await primaryDriver(page, testInfo);
      const before = await readBoard(page);
      const rect = findValidRect(before)!;
      const { start, end } = dragPoints(before, rect);

      await drag(page, driver, start, end);
      expect(await selectedIds(page)).toEqual([...rect.ids].sort());

      await page.setViewportSize({ width: vp.height, height: vp.width });
      await waitForSettledBoard(page, before.cols === 17 ? 17 : 10);
      expect(await selectedIds(page)).toEqual([]);
      await driver.up(end);
      await expect(score(page)).toHaveText('0');
      expect(await clearedIds(page)).toEqual([]);

      // Same canonical apples, transposed for display; scoring still works.
      const rotated = await readBoard(page);
      const values = new Map(before.cells.map((c) => [c.id, c.value]));
      for (const c of rotated.cells) expect(c.value).toBe(values.get(c.id));
      const next = findValidRect(rotated)!;
      await clearRect(page, await primaryDriver(page, testInfo), next);
    });
  });
}

test.describe('trusted touch input (Chromium DevTools protocol)', () => {
  test.use({ viewport: { width: 390, height: 844 } });
  test.skip(({ browserName, hasTouch }) => browserName !== 'chromium' || !hasTouch, 'needs CDP touch');

  test('touchcancel drops the selection', async ({ page }) => {
    await startGame(page, 707);
    const board = await readBoard(page);
    const rect = findValidRect(board)!;
    const { start, end } = dragPoints(board, rect);
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: string, pts: { x: number; y: number; id: number }[]) =>
      cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: pts });

    await touch('touchStart', [{ ...start, id: 1 }]);
    await touch('touchMove', [{ ...end, id: 1 }]);
    await nextFrames(page);
    expect(await selectedIds(page)).toEqual([...rect.ids].sort());
    await touch('touchCancel', []);
    await nextFrames(page);
    expect(await selectedIds(page)).toEqual([]);
    await expect(score(page)).toHaveText('0');
  });

  test('two-finger touch keeps the first finger in control', async ({ page }) => {
    await startGame(page, 808);
    const board = await readBoard(page);
    const rect = findValidRect(board)!;
    const { start, end } = dragPoints(board, rect);
    const far = board.at(board.rows - 1, board.cols - 1);
    const farPt = { x: far.x + far.size / 2, y: far.y + far.size / 2 };
    const cdp = await page.context().newCDPSession(page);
    const touch = (type: string, pts: { x: number; y: number; id: number }[]) =>
      cdp.send('Input.dispatchTouchEvent', { type: type as 'touchStart', touchPoints: pts });

    await touch('touchStart', [{ ...start, id: 1 }]);
    await touch('touchStart', [
      { ...start, id: 1 },
      { ...farPt, id: 2 },
    ]);
    await touch('touchMove', [
      { ...end, id: 1 },
      { x: farPt.x - far.size * 2, y: farPt.y, id: 2 },
    ]);
    await nextFrames(page);
    expect(await selectedIds(page)).toEqual([...rect.ids].sort());

    // CDP touchEnd lists the points being lifted: second finger first.
    await touch('touchEnd', [{ x: farPt.x - far.size * 2, y: farPt.y, id: 2 }]);
    await nextFrames(page);
    expect(await selectedIds(page)).toEqual([...rect.ids].sort());
    await expect(score(page)).toHaveText('0');

    await touch('touchEnd', [{ ...end, id: 1 }]);
    await expect(score(page)).toHaveText(String(rect.count));
    expect(await clearedIds(page)).toEqual([...rect.ids].sort());
  });
});
