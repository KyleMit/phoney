/// <reference lib="dom" />
import { expect, test } from '@playwright/test';
import { openApp, pressNav } from './helpers';

test('a photo expands, zooms, closes by swipe, and opens the shared react and reply controls', async ({
  page,
}) => {
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  await page.getByTestId('chat-row-auntie').click();
  const thumb = page.getByRole('button', { name: 'Open photo' });
  const viewer = page.getByTestId('photo-viewer');
  const picture = viewer.locator('[data-photo-surface]');
  const settle = () =>
    picture.evaluate(async (el) => {
      await Promise.all(el.getAnimations().map((animation) => animation.finished));
    });

  const size = (await thumb.boundingBox())!;
  await thumb.tap();
  await expect(viewer.getByRole('button', { name: 'Close photo' })).toBeFocused();
  await settle();
  const open = (await picture.boundingBox())!;
  expect(open.width).toBeGreaterThan(size.width + 100);

  await picture.dblclick();
  await expect(viewer).toHaveAttribute('data-zoomed', 'true');
  await settle();
  const zoomed = (await picture.boundingBox())!;
  expect(zoomed.width).toBeGreaterThan(open.width + 100);

  const centerX = open.x + open.width / 2;
  const centerY = open.y + open.height / 2;
  await page.mouse.move(centerX, centerY);
  await page.mouse.down();
  await page.mouse.move(centerX, centerY + 164, { steps: 8 });
  await page.mouse.up();
  await expect(viewer).toHaveCount(0);
  await expect(thumb).toBeFocused();

  await thumb.tap();
  await settle();
  await viewer.getByRole('button', { name: 'React' }).tap();
  await expect(viewer).toHaveCount(0);
  await expect(page.getByRole('dialog', { name: 'React to message' })).toBeVisible();
  await pressNav(page, 'Back');

  await thumb.tap();
  await settle();
  await viewer.getByRole('button', { name: 'Reply' }).tap();
  await expect(viewer).toHaveCount(0);
  await expect(page.getByText('Replying to Auntie', { exact: true })).toBeVisible();
  await pressNav(page, 'Back');

  await thumb.tap();
  await expect(viewer).toBeVisible();
  await pressNav(page, 'Back');
  await expect(viewer).toHaveCount(0);
  await expect(thumb).toBeFocused();
});
