/// <reference lib="dom" />
import { expect, test } from '@playwright/test';
import { openApp, pressNav } from './helpers';

test('replay keeps one message and a settled die remains settled after reopening', async ({
  page,
}) => {
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  const open = () => page.getByTestId('chat-row-mom').tap();
  await open();
  const composer = page.getByTestId('composer');
  const tray = page.getByTestId('effects-tray');
  const rows = page.getByTestId('msg');
  await composer.getByRole('button', { name: 'Effects' }).tap();
  await tray.getByRole('button', { name: 'Confetti' }).tap();

  const replay = page.getByRole('button', { name: 'Sent with confetti · Replay' });
  const effect = page.getByTestId('effect');
  const first = await effect.elementHandle();
  await replay.tap();
  await expect.poll(() => first!.evaluate((element) => element.isConnected)).toBe(false);
  await expect(effect.locator(':scope > *')).toHaveCount(80);
  await expect(replay).toHaveCount(1);
  await expect(rows.filter({ has: replay })).toHaveCount(1);

  await composer.getByRole('button', { name: 'Effects' }).tap();
  await tray.getByRole('button', { name: 'Roll dice' }).tap();
  const rolling = page.getByLabel('Rolling dice');
  await expect(rolling).toBeVisible();
  const id = await rolling.evaluate((die) =>
    die.closest('[data-msg-id]')?.getAttribute('data-msg-id'),
  );
  const result = page.locator(`[data-msg-id="${id}"]`).getByText(/^Rolled a [1-6]$/);
  await expect(result).toBeVisible();
  const value = await result.textContent();
  await pressNav(page, 'Back');
  await open();
  await expect(result).toHaveText(value!);
  await expect(effect).toHaveCount(0);
  await expect(page.getByLabel('Rolling dice')).toHaveCount(0);
});
