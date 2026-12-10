/// <reference lib="dom" />
import { expect, test } from '@playwright/test';

test('a second touch cancels the launcher gesture', async ({ page }) => {
  await page.goto('/');
  const launcher = page.getByTestId('launcher');
  await expect(launcher).toHaveAttribute('aria-hidden', 'false');

  // Reproduce two stationary fingers far enough apart to look like a swipe if their points mix.
  await launcher.evaluate((element) => {
    const first = { pointerId: 1, isPrimary: true, clientX: 120, clientY: 530 };
    const second = { pointerId: 2, isPrimary: false, clientX: 300, clientY: 720 };
    for (const [type, point] of [
      ['pointerdown', first],
      ['pointerdown', second],
      ['pointerup', first],
      ['pointerup', second],
    ] as const) {
      element.dispatchEvent(
        new PointerEvent(type, { bubbles: true, pointerType: 'touch', ...point }),
      );
    }
  });

  await expect(page.getByTestId('drawer')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByTestId('shade')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.locator('[data-app-layer]:not([data-app-hidden])')).toHaveCount(0);
});

test('a swipe on an app tile opens the drawer and a tap opens the app', async ({ page }) => {
  await page.goto('/');
  const tile = page.getByTestId('launcher').locator('[data-app="calculator"]');
  await expect(tile).toBeVisible();
  const box = await tile.boundingBox();
  if (!box) throw new Error('Calculator tile has no bounds');
  const x = box.x + box.width / 2;

  // The press and release both land on the tile, where the browser can produce a click.
  await page.mouse.move(x, box.y + box.height - 4);
  await page.mouse.down();
  await page.mouse.move(x, box.y + 4, { steps: 8 });
  await page.mouse.up();

  await expect(page.getByTestId('drawer')).toHaveAttribute('aria-hidden', 'false');
  const app = page.locator('[data-app-layer="calculator"]');
  await expect(app).toHaveAttribute('data-app-hidden', '');

  await page.reload();
  await tile.tap();
  await expect(app).toHaveAttribute('aria-hidden', 'false');
});
