/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';

test('the drawer follows the first vertical direction and settles after reversing', async ({
  page,
}) => {
  await page.goto('/?lock=0');
  const launcher = page.getByTestId('launcher');
  const drawer = page.getByTestId('drawer');
  const calculator = launcher.locator('[data-app="calculator"]');
  const box = await calculator.boundingBox();
  const drawerBox = await drawer.boundingBox();
  if (!box || !drawerBox) throw new Error('Launcher or drawer has no bounds');

  const x = box.x + box.width / 2;
  const y = box.y + box.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - drawerBox.height * 0.2, { steps: 5 });
  await expect(drawer).toHaveCSS('transition-property', 'none');
  await expect.poll(() => drawer.evaluate((el) => Number(el.style.opacity))).toBeCloseTo(0.4, 1);
  await expect.poll(() => launcher.evaluate((el) => Number(el.style.opacity))).toBeCloseTo(0.8, 1);
  await expect(drawer).toHaveAttribute('aria-hidden', 'true');

  // Reverse, then pull beyond the original press. The same drawer returns to its closed edge.
  await page.mouse.move(x, y + 30, { steps: 5 });
  await expect(drawer).toHaveCSS('opacity', '0');
  await page.mouse.up();
  await expect(drawer).toHaveAttribute('aria-hidden', 'true');
  await expect(drawer).toHaveCSS('transition-duration', '0.3s, 0.3s');
  await expect(page.getByTestId('shade')).toHaveAttribute('aria-hidden', 'true');
  await expect(launcher).toHaveCSS('opacity', '1');
});

test('the status pull moves the shade and scrim together before settling open', async ({
  page,
}) => {
  await page.goto('/?lock=0');
  const status = await page.getByTestId('status-bar').boundingBox();
  const shade = page.getByTestId('shade');
  const shadeBox = await shade.boundingBox();
  if (!status || !shadeBox) throw new Error('Status bar or shade has no bounds');

  const x = status.x + status.width / 2;
  const y = status.y + status.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + shadeBox.height * 0.22, { steps: 4 });
  await expect(shade).toHaveCSS('transition-property', 'none');
  await expect
    .poll(() => page.getByTestId('shade-scrim').evaluate((el) => Number(el.style.opacity)))
    .toBeCloseTo(0.22, 1);
  await expect(shade).toHaveAttribute('aria-hidden', 'true');

  await page.mouse.move(x, y + shadeBox.height * 0.43, { steps: 4 });
  await page.mouse.up();
  await expect(shade).toHaveAttribute('aria-hidden', 'false');
  await expect(shade).toHaveCSS('transform', 'none');
  await expect(page.getByTestId('shade-scrim')).toHaveCSS('opacity', '1');
});

async function touchSwipe(page: Page, x: number, y: number, distance: number) {
  const input = await page.context().newCDPSession(page);
  try {
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    for (let step = 1; step <= 6; step++) {
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: Math.round(y + (distance * step) / 6) }],
      });
    }
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await input.detach();
  }
}

test('an overflowing drawer scrolls and allows a close gesture only from the top', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 390, height: 630 });
  await page.goto('/?lock=0');
  await page.getByTestId('launcher').locator('[data-app="drawer"]').tap();
  const drawer = page.getByTestId('drawer');
  const search = drawer.getByRole('button', { name: 'Search apps' });
  await search.tap();
  await expect(drawer).toHaveCSS('transform', 'none');
  const grid = page.getByTestId('drawer-grid');
  const supportsDirectionalPan = browserName === 'chromium';
  await expect(grid).toHaveCSS('touch-action', supportsDirectionalPan ? 'pan-down' : 'pan-y');

  const drawerBox = await drawer.boundingBox();
  const gridBox = await grid.boundingBox();
  const searchBox = await search.boundingBox();
  if (!drawerBox || !gridBox || !searchBox) throw new Error('Drawer controls have no bounds');

  const gridX = Math.round(gridBox.x + gridBox.width / 2);
  const gridY = Math.round(gridBox.y + gridBox.height * 0.7);
  if (supportsDirectionalPan) {
    const scrollEnd = grid.evaluate(
      (el) =>
        new Promise<void>((resolve) =>
          el.addEventListener('scrollend', () => resolve(), { once: true }),
        ),
    );
    await Promise.all([scrollEnd, touchSwipe(page, gridX, gridY, -70)]);
  } else {
    // Playwright supplies native drag injection for Chromium only.
    await grid.evaluate((el) => (el.scrollTop = 50));
  }
  await expect.poll(() => grid.evaluate((el) => el.scrollTop)).toBeGreaterThan(0);
  await expect(grid).toHaveCSS('touch-action', 'pan-y');

  const searchX = searchBox.x + searchBox.width / 2;
  const searchY = searchBox.y + searchBox.height / 2;
  const closeDistance = drawerBox.height * 0.45;
  await page.mouse.move(searchX, searchY);
  await page.mouse.down();
  await page.mouse.move(searchX, searchY + closeDistance, { steps: 5 });
  await page.mouse.up();
  await expect(drawer).toHaveAttribute('aria-hidden', 'false');
  await grid.evaluate((el) => (el.scrollTop = 0));
  await expect(grid).toHaveCSS('touch-action', supportsDirectionalPan ? 'pan-down' : 'pan-y');

  if (supportsDirectionalPan) {
    await touchSwipe(page, gridX, Math.round(gridBox.y + 20), closeDistance);
  } else {
    await page.mouse.move(searchX, searchY);
    await page.mouse.down();
    await page.mouse.move(searchX, searchY + closeDistance, { steps: 5 });
    await page.mouse.up();
  }
  await expect(drawer).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByTestId('keyboard')).toHaveAttribute('aria-hidden', 'true');
});
