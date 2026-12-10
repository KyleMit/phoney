/// <reference lib="dom" />
import { expect, test } from '@playwright/test';
import { openApp, pressNav } from './helpers';

test('a background Crew reply opens its highlighted message and Back returns to Home', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/?lock=0&sounds=0');
  await openApp(page, 'Crew');
  await page.getByText('DMs', { exact: true }).click();
  await page.getByText('Bear', { exact: true }).click();
  await page.getByTestId('crew-composer').click();
  const keyboard = page.getByTestId('keyboard');
  await keyboard.locator('[data-k="h"]').tap();
  await keyboard.locator('[data-k="i"]').tap();
  await page.getByLabel('Send', { exact: true }).first().click();
  await expect(page.getByTestId('crew-msg').getByText(/^hi$/i)).toBeVisible();
  await pressNav(page, 'Home');
  await page.clock.fastForward(3_250);
  await page.getByTestId('heads-up').getByText('Bear', { exact: true }).click();
  const reply = page
    .getByTestId('crew-msg')
    .filter({ has: page.getByTestId('crew-message-flash') });
  await expect(reply).toBeVisible();
  await expect(reply).toHaveAttribute('data-message-id', /^m/);
  await expect(reply.getByText('Bear', { exact: true })).toBeVisible();
  await pressNav(page, 'Back');
  await expect(page.getByText('toybox', { exact: true })).toBeVisible();
});
