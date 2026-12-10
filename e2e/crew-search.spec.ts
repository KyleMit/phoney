/// <reference lib="dom" />
import { expect, test } from '@playwright/test';
import { openApp, pressNav } from './helpers';

test('Crew search highlights a match and centers its message in a long channel', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.addInitScript(() => {
    localStorage.setItem(
      'phoney:crew.sent',
      JSON.stringify({
        v: 1,
        d: {
          general: Array.from({ length: 41 }, (_, index) => ({
            id: `search-${index}`,
            who: index % 2 === 0 ? 'me' : 'bear',
            text: index === 20 ? 'Zebra says hello!' : `Message ${index}`,
            time: '9:00 AM',
            at: Date.now(),
          })),
        },
      }),
    );
  });
  await page.goto('/?lock=0&sounds=0');
  await openApp(page, 'Crew');
  await page
    .getByRole('navigation', { name: 'Crew tabs' })
    .getByRole('button', { name: 'Search', exact: true })
    .tap();
  const field = page.getByTestId('crew-search');
  const keyboard = page.getByTestId('keyboard');
  await field.tap();
  for (const letter of 'zebra') await keyboard.locator(`[data-k="${letter}"]`).tap();
  const hit = page.getByRole('button', { name: /Zebra says hello!/ });
  await expect(hit.getByText('Zebra', { exact: true })).toHaveCSS(
    'background-color',
    'rgb(255, 240, 191)',
  );
  await hit.tap();
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  const log = page.getByTestId('crew-messages');
  const target = log.locator('[data-message-id="search-20"]');
  await expect(target.getByTestId('crew-message-flash')).toBeVisible();
  await expect
    .poll(() =>
      target.evaluate((row) => {
        const bounds = row.getBoundingClientRect();
        const viewport = row.parentElement!.getBoundingClientRect();
        return Math.abs(bounds.top + bounds.height / 2 - viewport.top - viewport.height / 2);
      }),
    )
    .toBeLessThan(3);

  await pressNav(page, 'Back');
  await expect(field).toHaveText(/zebra/i);
});
