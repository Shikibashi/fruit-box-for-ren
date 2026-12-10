import { expect, test } from '@playwright/test';
import {
  VIEWPORTS,
  clearRect,
  clearedIds,
  drag,
  dragPoints,
  findInvalidRect,
  findValidRect,
  primaryDriver,
  readBoard,
  score,
  selectedIds,
  startGame,
} from './board';

for (const vp of VIEWPORTS) {
  test.describe(`gameplay @ ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('valid combination highlights, clears and scores', async ({ page }, testInfo) => {
      await startGame(page, 101);
      const driver = await primaryDriver(page, testInfo);
      const board = await readBoard(page);
      const rect = findValidRect(board);
      expect(rect, 'seeded board has a valid rectangle').toBeDefined();
      await clearRect(page, driver, rect!);
    });

    test('invalid selection highlights but clears nothing', async ({ page }, testInfo) => {
      await startGame(page, 202);
      const driver = await primaryDriver(page, testInfo);
      const board = await readBoard(page);
      const rect = findInvalidRect(board);
      const { start, end } = dragPoints(board, rect);

      await drag(page, driver, start, end);
      expect(await selectedIds(page)).toEqual([...rect.ids].sort());
      await driver.up(end);

      await expect.poll(() => selectedIds(page)).toEqual([]);
      await expect(score(page)).toHaveText('0');
      expect(await clearedIds(page)).toEqual([]);
    });

    test('consecutive combinations and partially cleared board', async ({ page }, testInfo) => {
      await startGame(page, 303);
      const driver = await primaryDriver(page, testInfo);
      const valuesBefore = new Map((await readBoard(page)).cells.map((c) => [c.id, c.value]));

      // Several back-to-back clears, each scored on top of the last.
      let expected = 0;
      for (let i = 0; i < 3; i++) {
        const rect = findValidRect(await readBoard(page));
        expect(rect, `valid rectangle #${i + 1}`).toBeDefined();
        await clearRect(page, driver, rect!);
        expected += rect!.count;
        await expect(score(page)).toHaveText(String(expected));
      }

      // Keep clearing until a valid rectangle spans already-cleared gaps.
      let spanning = findValidRect(await readBoard(page), (r) => r.clearedInside > 0);
      for (let i = 0; !spanning && i < 15; i++) {
        const rect = findValidRect(await readBoard(page));
        expect(rect).toBeDefined();
        await clearRect(page, driver, rect!);
        expected += rect!.count;
        spanning = findValidRect(await readBoard(page), (r) => r.clearedInside > 0);
      }
      expect(spanning, 'a valid rectangle that encloses cleared cells').toBeDefined();
      await clearRect(page, driver, spanning!);
      expected += spanning!.count;
      await expect(score(page)).toHaveText(String(expected));

      // Dragging over nothing but empty cells selects and scores nothing.
      const board = await readBoard(page);
      const empty = board.cells.find((c) => c.cleared)!;
      const p = { x: empty.x + empty.size * 0.3, y: empty.y + empty.size * 0.3 };
      await drag(page, driver, p, { x: empty.x + empty.size * 0.7, y: empty.y + empty.size * 0.7 });
      expect(await selectedIds(page)).toEqual([]);
      await driver.up(p);
      await expect(score(page)).toHaveText(String(expected));

      // Clearing never alters surviving apples or the 170-cell canonical board.
      const after = await readBoard(page);
      expect(after.cells).toHaveLength(170);
      for (const cell of after.cells) {
        if (!cell.cleared) expect(cell.value).toBe(valuesBefore.get(cell.id));
      }
      const totalCleared = after.cells.filter((c) => c.cleared).length;
      expect(totalCleared).toBe(expected);
    });
  });
}
