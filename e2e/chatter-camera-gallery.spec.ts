/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { openApp, pressNav } from './helpers';

async function openDad(page: Page) {
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  await page.getByTestId('chat-row-dad').click();
}

test('camera preview is unsent until confirmation and Back retakes', async ({ page }) => {
  await openDad(page);
  const rows = page.getByTestId('msg');
  const count = await rows.count();
  const camera = page.getByTestId('camera');
  const take = camera.getByRole('button', { name: 'Take photo' });
  await page.getByRole('button', { name: 'Camera', exact: true }).tap();
  await camera.getByRole('button', { name: 'Flip camera' }).tap();
  await expect(camera.getByTestId('camera-scene')).toHaveText('🏖️🐚');
  await take.tap();
  await expect(camera.getByRole('button', { name: 'Retake' })).toBeVisible();
  await expect(rows).toHaveCount(count);

  await pressNav(page, 'Back');
  await expect(take).toBeVisible();
  await expect(rows).toHaveCount(count);
  await take.tap();
  await camera.getByRole('button', { name: 'Send to Daddy' }).tap();
  await expect(camera).toHaveCount(0);
  await expect(rows.nth(count)).toHaveText(/🏖️🐚/);
});

test('gallery selects in order and can be swiped closed without sending', async ({ page }) => {
  await openDad(page);
  const rows = page.getByTestId('msg');
  const count = await rows.count();
  const gallery = page.getByTestId('gallery');
  const open = () => page.getByRole('button', { name: 'Gallery' }).tap();
  await open();
  await gallery.getByRole('button', { name: 'Photo 3' }).tap();
  await expect(gallery.getByRole('button', { name: 'Photo 3' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );

  const bounds = (await gallery.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + 18;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 180, { steps: 8 });
  await expect.poll(async () => (await gallery.boundingBox())!.y).toBeGreaterThan(y + 80);
  await page.mouse.up();
  await expect(gallery).toHaveCount(0);
  await expect(rows).toHaveCount(count);

  await open();
  await gallery.getByRole('button', { name: 'Photo 2' }).tap();
  await gallery.getByRole('button', { name: 'Photo 1' }).tap();
  await expect(rows).toHaveCount(count);
  await gallery.getByRole('button', { name: 'Send 2' }).tap();
  await expect(gallery).toHaveCount(0);
  await expect(rows.nth(count)).toHaveText(/🏖️🐚/);
  await expect(rows.nth(count + 1)).toHaveText(/🐶⚽/);
});
