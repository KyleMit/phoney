import { expect, test, type Page } from '@playwright/test';
import { pressNav } from './helpers';

const picker = (page: Page) => page.getByRole('dialog', { name: 'Wallpaper' });
const phone = (page: Page) => page.locator('[data-screen-label="Phoney"]');
const storageKey = 'phoney:shell.wallpaper';

async function emptyWallpaperPoint(page: Page) {
  const launcher = page.getByTestId('launcher');
  await expect(launcher).toHaveCSS('transform', 'none');
  const [grid, dock] = await Promise.all([
    launcher.locator('[data-launcher-zone="grid"]').boundingBox(),
    launcher.locator('[data-launcher-zone="dock"]').boundingBox(),
  ]);
  if (!grid || !dock) throw new Error('Launcher grid or dock has no visible bounds');
  return { x: grid.x + grid.width / 2, y: (grid.y + grid.height + dock.y) / 2 };
}

async function openPicker(page: Page) {
  const { x, y } = await emptyWallpaperPoint(page);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.clock.fastForward(510);
  await expect(picker(page)).toBeVisible();
  await page.mouse.up();
  await expect(picker(page)).toBeVisible();
}

test('holding empty wallpaper opens a live picker and saves the choice', async ({
  browserName,
  page,
}) => {
  await page.clock.install();
  await page.goto('/?lock=0&sounds=0');
  if (browserName === 'chromium') {
    const input = await page.context().newCDPSession(page);
    try {
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [await emptyWallpaperPoint(page)],
      });
      await page.clock.fastForward(550);
      await expect(picker(page)).toBeVisible();
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally {
      await input.detach();
    }
  } else {
    await openPicker(page);
  }

  await expect(picker(page)).toBeVisible();
  await expect(picker(page).getByRole('button')).toHaveText([
    'Geometric',
    'Berry',
    'Forest',
    'Night',
  ]);
  await expect(page.getByTestId('nav')).toHaveCSS('background-color', 'rgb(29, 33, 36)');
  await expect(page.getByTestId('launcher')).toHaveCSS(
    'transform',
    'matrix(0.74, 0, 0, 0.74, 0, -112)',
  );

  const berry = picker(page).getByRole('button', { name: 'Berry' });
  await berry.tap();
  await expect(berry).toHaveAttribute('aria-pressed', 'true');
  await expect(phone(page)).toHaveCSS('background-color', 'rgb(74, 44, 79)');
  await expect
    .poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), storageKey))
    .toEqual({ v: 1, d: 'Berry' });
  await page.reload();
  await expect(picker(page)).toHaveCount(0);
  await expect(phone(page)).toHaveCSS('background-color', 'rgb(74, 44, 79)');
});

test('a second pointer cancels a pending hold and leaves an opened picker in place', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/?lock=0&sounds=0');
  const { x, y } = await emptyWallpaperPoint(page);
  await page.mouse.move(x, y);
  const secondTouch = { pointerId: 9, pointerType: 'touch', isPrimary: false };

  await page.mouse.down();
  await phone(page).dispatchEvent('pointerdown', secondTouch);
  await page.clock.fastForward(550);
  await page.mouse.up();
  await expect(picker(page)).toHaveCount(0);

  await page.mouse.down();
  await page.clock.fastForward(550);
  await expect(picker(page)).toBeVisible();
  await page.getByTestId('wallpaper-backdrop').dispatchEvent('pointerdown', secondTouch);
  await page.mouse.up();

  await expect(picker(page)).toBeVisible();
  await expect(page.getByTestId('drawer')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByTestId('shade')).toHaveAttribute('aria-hidden', 'true');
});

test('the picker closes outside, on a downward swipe, and using Home or Back', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?lock=0&sounds=0');

  await openPicker(page);
  await page.getByTestId('wallpaper-backdrop').click({ position: { x: 12, y: 90 } });
  await expect(picker(page)).toHaveCount(0);

  await openPicker(page);
  await expect(picker(page)).toHaveCSS('transform', 'none');
  const box = await picker(page).boundingBox();
  if (!box) throw new Error('Wallpaper picker has no visible bounds');
  await page.mouse.move(box.x + box.width / 2, box.y + 18);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2, box.y + 120, { steps: 4 });
  await page.mouse.up();
  await expect(picker(page)).toHaveCount(0);

  for (const button of ['Home', 'Back'] as const) {
    await openPicker(page);
    await pressNav(page, button);
    await expect(picker(page)).toHaveCount(0);
  }
  await expect(page.getByTestId('launcher')).toHaveCSS('transform', 'none');
});

test('an explicit URL wallpaper wins and invalid saved values fall back', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?lock=0&wallpaper=Night&sounds=0');
  await openPicker(page);
  await expect(picker(page).getByRole('button', { name: 'Night' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await picker(page).getByRole('button', { name: 'Forest' }).tap();
  await expect(phone(page)).toHaveCSS('background-color', 'rgb(18, 26, 44)');
  await expect
    .poll(() => page.evaluate((key) => JSON.parse(localStorage.getItem(key) ?? 'null'), storageKey))
    .toEqual({ v: 1, d: 'Forest' });
  await page.goto('/?lock=0&wallpaper=Geometric&sounds=0');
  await expect(phone(page)).toHaveCSS('background-color', 'rgb(55, 71, 79)');

  await page.goto('/?lock=0&wallpaper=constructor&sounds=0');
  await expect(phone(page)).toHaveCSS('background-color', 'rgb(46, 61, 53)');
  await page.evaluate(
    (key) => localStorage.setItem(key, JSON.stringify({ v: 1, d: '__proto__' })),
    storageKey,
  );
  await page.goto('/?lock=0&sounds=0');
  await expect(phone(page)).toHaveCSS('background-color', 'rgb(55, 71, 79)');
});
