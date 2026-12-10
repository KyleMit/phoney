/// <reference lib="dom" />
import { expect, test, type Locator, type Page } from '@playwright/test';
import { pressNav } from './helpers';

function launcherParts(page: Page) {
  const launcher = page.getByTestId('launcher');
  return {
    launcher,
    grid: launcher.locator('[data-launcher-zone="grid"] [data-app]'),
    dock: launcher.locator('[data-launcher-zone="dock"] [data-app]'),
    tile: (id: string) => launcher.locator(`[data-app="${id}"]`),
  };
}

async function tileCenter(tile: Locator) {
  // Measuring during the real CSS settle can land the next press on a different app.
  await expect(tile).toHaveCSS('transform', 'none');
  const box = await tile.boundingBox();
  if (!box) throw new Error('App tile has no visible bounds');
  return { x: box.x + box.width / 2, y: box.y + box.height / 3 };
}

async function hold(page: Page, tile: Locator) {
  const { x, y } = await tileCenter(tile);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.clock.fastForward(510);
}

async function dragTo(page: Page, position: { x: number; y: number }) {
  await page.mouse.move(position.x, position.y, { steps: 4 });
}

test.beforeEach(async ({ page }) => {
  await page.clock.install();
  await page.goto('/?lock=0&sounds=0');
});

test('the app grid previews a long-press reorder and saves it after release', async ({ page }) => {
  const { grid, tile } = launcherParts(page);
  const first = await tileCenter(tile('puzzles'));
  await hold(page, tile('mochi'));
  await expect(tile('mochi').getByText('Mochi')).toHaveCSS('visibility', 'hidden');
  await expect
    .poll(() =>
      tile('mochi')
        .locator(':scope > div')
        .evaluate((face) => {
          return new DOMMatrixReadOnly(getComputedStyle(face).transform).a;
        }),
    )
    .toBeCloseTo(1.15, 2);

  await dragTo(page, first);
  await expect(tile('puzzles')).toHaveCSS('transform', /matrix/);
  await page.mouse.up();
  await page.clock.fastForward(260);
  await expect(grid.first()).toHaveAttribute('data-app', 'mochi');
  await expect(page.getByTestId('drawer')).toHaveAttribute('aria-hidden', 'true');

  await page.reload();
  await expect(grid.first()).toHaveAttribute('data-app', 'mochi');
});

test('dragging into the side of the dock swaps apps while Apps stays pinned', async ({ page }) => {
  const { dock, grid, tile } = launcherParts(page);
  const apps = await tileCenter(tile('drawer'));
  await hold(page, tile('mochi'));
  await dragTo(page, apps);
  await page.mouse.up();
  await page.clock.fastForward(260);
  await expect(grid.nth(2)).toHaveAttribute('data-app', 'mochi');

  const phone = await tileCenter(tile('phone'));
  await hold(page, tile('mochi'));
  await dragTo(page, phone);
  await page.mouse.up();
  await page.clock.fastForward(260);
  await expect(dock.first()).toHaveAttribute('data-app', 'mochi');
  await expect(dock.nth(1)).toHaveAttribute('data-app', 'drawer');
  await expect(grid.nth(2)).toHaveAttribute('data-app', 'phone');
});

test('Clock shortcuts remain after release, dismiss outside or via navigation, and open Clock', async ({
  page,
}) => {
  const { launcher, tile } = launcherParts(page);
  const menu = launcher.getByRole('dialog', { name: 'Clock shortcuts' });

  await hold(page, tile('clock'));
  await expect(menu.getByRole('button')).toHaveText(['Alarms', 'Timer', 'Stopwatch']);
  await page.mouse.up();
  await page.clock.fastForward(260);
  await expect(menu).toBeVisible();
  await expect(page.locator('[data-app-layer="clock"]')).toHaveAttribute('aria-hidden', 'true');
  await pressNav(page, 'Back');
  await expect(menu).toHaveCount(0);

  await hold(page, tile('clock'));
  await page.mouse.up();
  await page.clock.fastForward(260);
  await launcher.getByTestId('shortcut-backdrop').click({ position: { x: 8, y: 80 } });
  await expect(menu).toHaveCount(0);

  await hold(page, tile('clock'));
  await page.mouse.up();
  await page.clock.fastForward(260);
  await menu.getByRole('button', { name: 'Timer', exact: true }).click();
  await expect(page.getByTestId('clock-title')).toHaveText('Timers');
  await expect(menu).toHaveCount(0);
});

test('releasing a native touch hold keeps Clock shortcuts open', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Native touch injection requires Chromium CDP');
  const { launcher, tile } = launcherParts(page);
  const menu = launcher.getByRole('dialog', { name: 'Clock shortcuts' });
  const { x, y } = await tileCenter(tile('clock'));
  const input = await page.context().newCDPSession(page);
  try {
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    await page.clock.fastForward(550);
    await expect(menu).toBeVisible();
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await expect(menu).toBeVisible();
    await expect(page.locator('[data-app-layer="clock"]')).toHaveAttribute('aria-hidden', 'true');
    await menu.getByRole('button', { name: 'Stopwatch', exact: true }).tap();
    await expect(page.getByTestId('clock-title')).toHaveText('Stopwatch');
  } finally {
    await input.detach();
  }
});

test('a second touch or Home cancels a moved tile without saving', async ({ page }) => {
  const { launcher, grid, tile } = launcherParts(page);
  const first = await tileCenter(tile('puzzles'));
  await hold(page, tile('clock'));
  await dragTo(page, first);
  await expect(launcher.getByRole('dialog', { name: 'Clock shortcuts' })).toHaveCount(0);
  await launcher.dispatchEvent('pointerdown', {
    pointerId: 9,
    pointerType: 'touch',
    isPrimary: false,
  });
  await page.mouse.up();
  await page.clock.fastForward(260);
  await expect(grid.first()).toHaveAttribute('data-app', 'puzzles');

  await hold(page, tile('mochi'));
  await dragTo(page, first);
  // Activate Home while the mouse keeps holding the original pointer capture.
  await page
    .getByTestId('nav')
    .getByLabel('Home')
    .evaluate((button) => (button as HTMLElement).click());
  await page.mouse.up();
  await page.clock.fastForward(260);
  await page.reload();
  await expect(grid.first()).toHaveAttribute('data-app', 'puzzles');
});

test('a corrupt saved layout uses the default order', async ({ page }) => {
  await page.evaluate(() => {
    localStorage.setItem(
      'phoney:shell.layout',
      JSON.stringify({ v: 1, d: { grid: ['mochi'], dock: ['phone', 'mochi', 'chatter'] } }),
    );
  });
  await page.reload();
  const { grid, dock } = launcherParts(page);
  await expect(grid).toHaveCount(8);
  await expect(grid.first()).toHaveAttribute('data-app', 'puzzles');
  await expect(dock.nth(1)).toHaveAttribute('data-app', 'drawer');
});
