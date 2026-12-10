import { expect, test } from '@playwright/test';
import { openApp, pressNav } from './helpers';

test('Chatter search keeps Back and Clear separate', async ({ page }) => {
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  await page.getByTestId('chat-search').click();
  const keyboard = page.getByTestId('keyboard');
  const tabs = page.getByRole('navigation', { name: 'Chatter tabs' });
  await expect(tabs).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeVisible();

  for (const key of ['g', 'r', 'a', 'n', 'd']) {
    await keyboard.locator(`[data-k="${key}"]`).tap();
  }
  await expect(page.getByTestId('chat-row-grandma').locator('strong')).toHaveText('Grand');
  await expect(page.getByTestId('chat-row-mom')).toHaveCount(0);
  await pressNav(page, 'Back');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByLabel('Clear search')).toBeVisible();
  await pressNav(page, 'Back');
  await expect(page.getByRole('button', { name: 'Search', exact: true })).toBeVisible();
  await expect(tabs).toHaveCount(0);
  await pressNav(page, 'Back');
  await expect(tabs).toBeVisible();
});

test('holding a conversation opens chat actions without opening the thread', async ({ page }) => {
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  const row = page.getByTestId('chat-row-dad');
  await expect(row).toBeVisible();
  const bounds = (await row.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  await page.mouse.down();
  await expect(page.getByRole('dialog', { name: 'Chat actions' })).toBeVisible();
  await page.mouse.up();
  await expect(page.getByTestId('thread')).toHaveCount(0);
  await page.getByRole('button', { name: 'Archive', exact: true }).click();
  await expect(row).toHaveCount(0);
  await page.getByLabel('menu', { exact: true }).click();
  await page.getByRole('button', { name: 'Archived chats' }).click();
  await expect(row).toBeVisible();
  await page.getByRole('button', { name: 'Unarchive Daddy' }).click();
  await expect(page.getByText('No archived chats')).toBeVisible();
});
