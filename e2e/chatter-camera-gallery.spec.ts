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
  const flip = camera.getByRole('button', { name: 'Flip camera' });
  await page.getByRole('button', { name: 'Camera', exact: true }).tap();
  await flip.focus();
  await flip.press('Enter');
  await expect(camera.getByTestId('camera-scene')).toHaveText('🏖️🐚');
  await expect(flip).toBeFocused();
  await take.tap();
  await expect(camera.getByRole('button', { name: 'Retake' })).toBeVisible();
  await expect(camera.getByRole('button', { name: 'Send to Daddy' })).toBeFocused();
  await expect(rows).toHaveCount(count);

  await pressNav(page, 'Back');
  await expect(take).toBeFocused();
  await expect(rows).toHaveCount(count);
  await take.tap();
  await camera.getByRole('button', { name: 'Send to Daddy' }).tap();
  await expect(camera).toHaveCount(0);
  await expect(rows.nth(count)).toHaveText(/🏖️🐚/);
});

test('a short gallery drag settles with focus still inside the gallery', async ({ page }) => {
  await openDad(page);
  const open = page.getByRole('button', { name: 'Gallery' });
  const gallery = page.getByTestId('gallery');
  const scrim = page.getByRole('button', { name: 'Close gallery' });
  await open.tap();
  await expect(gallery).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(gallery.getByRole('button', { name: 'Photo 9' })).toBeFocused();
  await gallery.evaluate(async (panel) => {
    await Promise.all(panel.getAnimations().map((animation) => animation.finished));
  });
  const bounds = (await gallery.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + 18;
  for (let drag = 0; drag < 2; drag += 1) {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 30, { steps: 10 });
    await expect.poll(async () => (await gallery.boundingBox())!.y).toBeGreaterThan(bounds.y + 24);
    expect(await scrim.evaluate((el) => el.getAnimations().some((a) => 'animationName' in a))).toBe(
      false,
    );
    // Release after the gesture's 100 ms velocity window has elapsed.
    await page.waitForTimeout(120);
    await page.mouse.up();
    expect(
      await gallery.evaluate((el) => el.getAnimations().some((a) => 'animationName' in a)),
    ).toBe(false);
    await expect.poll(async () => (await gallery.boundingBox())!.y).toBeCloseTo(bounds.y, 0);
  }
  await pressNav(page, 'Back');
  await expect(open).toBeFocused();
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
