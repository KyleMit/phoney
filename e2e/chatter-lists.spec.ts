import { expect, test } from '@playwright/test';
import { finishChatterMotion, openApp, pressNav } from './helpers';

test('Chatter search keeps Back and Clear separate', async ({ page }) => {
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  await page.getByTestId('chat-search').click();
  const search = page.locator('[data-screen="search"]');
  const keyboard = page.getByTestId('keyboard');
  const tabs = page.getByRole('navigation', { name: 'Chatter tabs' });
  await expect(tabs).toHaveCount(0);
  await expect(search.getByRole('button', { name: 'Search', exact: true })).toBeVisible();

  for (const key of ['g', 'r', 'a', 'n', 'd']) {
    await keyboard.locator(`[data-k="${key}"]`).tap();
  }
  await expect(search.getByTestId('chat-row-grandma').locator('strong')).toHaveText('Grand');
  await expect(search.getByTestId('chat-row-mom')).toHaveCount(0);
  await pressNav(page, 'Back');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByLabel('Clear search')).toBeVisible();
  await pressNav(page, 'Back');
  await expect(search.getByRole('button', { name: 'Search', exact: true })).toBeVisible();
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

test('Menu switches and the first-recipient chip fit at a narrow width', async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  const app = page.locator('[data-app-layer="chatter"]');
  await app.getByLabel('menu', { exact: true }).click();
  const track = app
    .getByRole('switch', { name: 'Active status' })
    .locator(':scope > div[aria-hidden]');
  await expect(track).toBeVisible();
  const appBounds = (await app.boundingBox())!;
  const trackBounds = (await track.boundingBox())!;
  expect(trackBounds.x + trackBounds.width).toBeLessThan(appBounds.x + appBounds.width);

  await app.getByRole('button', { name: 'New message' }).click();
  await finishChatterMotion(page);
  const chip = app.getByText('↵ Open', { exact: true });
  await expect(chip).toBeVisible();
  const chipBounds = (await chip.boundingBox())!;
  expect(chipBounds.x + chipBounds.width).toBeLessThan(appBounds.x + appBounds.width);
});
