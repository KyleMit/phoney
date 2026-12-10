/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { finishChatterMotion, openApp, pressNav } from './helpers';

async function openMom(page: Page) {
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  await page.getByTestId('chat-row-mom').click();
  await finishChatterMotion(page);
}

test('a quick-reaction hold persists its size and sliding off cancels', async ({ page }) => {
  await openMom(page);
  const quick = page.getByRole('button', { name: 'Quick reaction' });
  const messages = page.getByTestId('msg');
  const before = await messages.count();
  await expect(quick).toBeVisible();
  const bounds = (await quick.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height / 2;

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x - bounds.width, y);
  await page.mouse.up();
  await expect(messages).toHaveCount(before);

  await page.mouse.move(x, y);
  await page.mouse.down();
  await expect(quick.locator('[data-visible]')).toBeVisible();
  // Use the visual's own scale as the release condition, independent of frame pacing.
  await expect
    .poll(() =>
      quick
        .locator('[data-visible]')
        .evaluate((el) => (el as HTMLElement).style.getPropertyValue('--grown')),
    )
    .toBe('3.5');
  await page.mouse.up();

  const bubble = messages.nth(before).locator('[style*="--emoji-scale"]');
  await expect(bubble).toHaveCSS('font-size', '168px');
  await expect
    .poll(() =>
      page.evaluate(() =>
        JSON.parse(localStorage.getItem('phoney:chatter.threads')!).d.mom.msgs.some(
          (message: { scale?: number }) => message.scale === 3.5,
        ),
      ),
    )
    .toBe(true);
});

test('a hidden recording reopens as an unsent, playable preview', async ({ page }) => {
  await openMom(page);
  const messages = page.getByTestId('msg');
  const before = await messages.count();
  await page.getByRole('button', { name: 'Record' }).click();
  const recording = page.getByTestId('voice-recording');
  await expect(recording.getByRole('button', { name: 'Stop recording' })).toBeVisible();
  await pressNav(page, 'Home');
  await openApp(page, 'Chatter');
  await expect(recording.getByRole('button', { name: 'Play voice message' })).toBeVisible();
  await expect(messages).toHaveCount(before);

  await recording.getByRole('button', { name: 'Playback speed 1×' }).click();
  await expect(recording.getByRole('button', { name: 'Playback speed 1.5×' })).toBeVisible();
  await recording.getByRole('button', { name: 'Play voice message' }).click();
  await expect(recording.getByRole('button', { name: 'Pause voice message' })).toBeVisible();
  await recording.getByRole('button', { name: 'Send recording' }).click();
  await expect(recording).toHaveCount(0);
  const sent = messages.nth(before);
  await expect(sent.getByRole('button', { name: 'Play voice message' })).toBeVisible();
  await expect(sent.locator('[data-bubble-gradient]')).toHaveCSS(
    'background-image',
    /linear-gradient/,
  );
});
