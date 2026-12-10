/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { finishChatterMotion, openApp } from './helpers';

async function openChatter(page: Page) {
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
}

test('ending an audio call posts its connected time and clears the keyboard before calling', async ({
  page,
}) => {
  await openChatter(page);
  await page.getByTestId('chat-row-dad').click();
  await page.getByTestId('composer-field').click();
  const keyboard = page.getByTestId('keyboard');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'false');
  await keyboard.locator('[data-k=h]').tap();
  await page.getByRole('button', { name: 'Call', exact: true }).click();
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  const dialer = page.getByTestId('call-screen');
  await expect(dialer.getByText(/^0:\d{2}$/)).toBeVisible({ timeout: 6000 });
  const card = page.getByTestId('call-card');
  await expect(card).toHaveCount(0);
  await dialer.getByLabel('End call').click();
  await expect(card.getByText('Audio call', { exact: true })).toBeVisible();
  await expect(card.getByText(/^0:\d{2}$/)).toBeVisible();
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');

  await expect(dialer).toBeHidden();
  await expect(page.getByTestId('composer-field')).toHaveText(/h/i);
  await page.getByRole('button', { name: 'Back', exact: true }).first().click();
  const row = page.getByTestId('chat-row-dad');
  await expect(row).toContainText('You called Daddy');
  await expect(row.getByLabel('Seen', { exact: true })).toHaveCount(0);
  await finishChatterMotion(page);
  await page.getByTestId('chat-row-dad').click();
  await card.getByRole('button', { name: 'Call back' }).click();
  await expect(dialer).toBeVisible();
});

test('a group header uses two faces and withholds activity when sharing is disabled', async ({
  page,
}) => {
  await page.addInitScript(() => {
    localStorage.setItem(
      'phoney:chatter.menu',
      JSON.stringify({ v: 1, d: { active: false, notif: true, vanish: false } }),
    );
  });
  await openChatter(page);
  const group = page.getByTestId('chat-row-playgroup');
  await expect(group.getByTestId('group-avatar')).toContainText('🐰🐶');
  await group.click();
  await expect(page.getByText('5 members')).toBeVisible();
  await expect(page.getByText('Bunny is active')).toHaveCount(0);
  const video = page.getByRole('button', { name: 'Video', exact: true });
  const hitTarget = await video.evaluate((el) => ({
    width: (el as HTMLElement).offsetWidth,
    height: (el as HTMLElement).offsetHeight,
  }));
  expect(hitTarget.width).toBeGreaterThanOrEqual(44);
  expect(hitTarget.height).toBeGreaterThanOrEqual(44);
  await expect(video.locator('svg')).toHaveAttribute('width', '26');
  await page.getByRole('button', { name: 'Call', exact: true }).click();
  const dialer = page.getByTestId('call-screen');
  await dialer.getByText('Video', { exact: true }).click();
  await expect(dialer.getByText('Camera', { exact: true })).toBeVisible();
  await dialer.getByLabel('End call').click();
  await expect(page.getByTestId('call-card')).toHaveText(/Video callCall back/);
});

test('calling from Info or a completed call card pauses the retained voice message', async ({
  page,
}) => {
  await openChatter(page);
  await page.getByTestId('chat-row-puppy').click();
  await finishChatterMotion(page);
  const thread = page.getByTestId('thread');
  const play = thread.getByRole('button', { name: 'Play voice message', includeHidden: true });
  const pause = thread.getByRole('button', { name: 'Pause voice message', includeHidden: true });
  await play.click();
  await page.getByRole('button', { name: 'Info', exact: true }).click();
  const info = page.getByTestId('info-sheet');
  await expect(info).toBeVisible();
  await expect(pause).toHaveCount(1);
  await info.getByRole('button', { name: 'Audio', exact: true }).click();
  const dialer = page.getByTestId('call-screen');
  await expect(dialer).toBeVisible();
  await expect(play).toHaveCount(1);
  await dialer.getByLabel('End call').click();
  await expect(dialer).toBeHidden();
  await expect(info).toBeVisible();
  await info.getByRole('button', { name: 'Close', exact: true }).click();
  await finishChatterMotion(page);

  await play.click();
  await expect(pause).toHaveCount(1);
  await page.getByTestId('call-card').getByRole('button', { name: 'Call back' }).click();
  await expect(dialer).toBeVisible();
  await expect(play).toHaveCount(1);
});
