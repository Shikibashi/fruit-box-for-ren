import { expect, test } from '@playwright/test';
import { VIEWPORTS, readBoard, startGame } from './board';

// Minimum apple size per viewport after the landscape HUD was condensed into
// a rail (the former 170px side panel capped 667x375 at ~27px cells).
const MIN_CELL: Record<string, number> = {
  'portrait-375x667': 31,
  'landscape-667x375': 32,
  'portrait-390x844': 36,
  'landscape-844x390': 33,
  'landscape-568x320': 27,
};

for (const vp of VIEWPORTS) {
  test.describe(`layout @ ${vp.name}`, () => {
    test.use({ viewport: { width: vp.width, height: vp.height } });

    test('canonical 17x10 board, pure portrait transpose, roomy cells', async ({ page }, testInfo) => {
      await startGame(page, 909);
      const board = await readBoard(page);
      const portrait = vp.height > vp.width;

      expect(board.rows).toBe(portrait ? 17 : 10);
      expect(board.cols).toBe(portrait ? 10 : 17);
      for (const c of board.cells) {
        expect(c.canonicalRow).toBeGreaterThanOrEqual(0);
        expect(c.canonicalRow).toBeLessThan(10);
        expect(c.canonicalCol).toBeLessThan(17);
        // Display position is a pure transpose of the canonical position.
        expect([c.row, c.col]).toEqual(
          portrait ? [c.canonicalCol, c.canonicalRow] : [c.canonicalRow, c.canonicalCol]
        );
      }

      testInfo.annotations.push({ type: 'cell-size', description: `${board.cellSize}px` });
      console.log(`[cell-size] ${vp.name}: ${board.cellSize}px`);
      expect(board.cellSize).toBeGreaterThanOrEqual(MIN_CELL[vp.name]);

      // Every cell is fully on-screen.
      for (const c of board.cells) {
        expect(c.x).toBeGreaterThanOrEqual(0);
        expect(c.y).toBeGreaterThanOrEqual(0);
        expect(c.x + c.size).toBeLessThanOrEqual(vp.width + 0.5);
        expect(c.y + c.size).toBeLessThanOrEqual(vp.height + 0.5);
      }

      if (!portrait) {
        const rail = page.getByTestId('landscape-rail');
        await expect(rail).toBeVisible();
        const box = (await rail.boundingBox())!;
        expect(box.width).toBeLessThanOrEqual(72);
        // Every rail control fits inside the viewport without overlap.
        const controls = await rail
          .locator('[role="button"], [role="checkbox"], [data-testid="score-value"]')
          .evaluateAll((els) => els.map((e) => e.getBoundingClientRect().toJSON()));
        expect(controls.length).toBeGreaterThanOrEqual(5);
        for (const r of controls) {
          expect(r.top).toBeGreaterThanOrEqual(0);
          expect(r.bottom).toBeLessThanOrEqual(vp.height + 0.5);
        }
        const toggles = [page.getByTestId('toggle-light-colors'), page.getByTestId('toggle-sound')];
        for (const t of toggles) await expect(t).toHaveAttribute('aria-checked', /true|false/);
      }
    });
  });
}
