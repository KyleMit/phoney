/// <reference lib="dom" />
// page.evaluate() callbacks run in the browser.
import { expect, test } from '@playwright/test';
import { openApp } from './helpers';

// Playwright drives service workers reliably only in Chromium; iOS offline is
// covered by the same precache manifest and checked by hand on a device.
test.skip(({ browserName }) => browserName !== 'chromium', 'service workers: Chromium only');

test('works offline after the first visit, including lazy-loaded apps', async ({
  page,
  context,
}) => {
  await page.goto('/?lock=0');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));

  await context.setOffline(true);
  await page.reload();
  await expect(page.getByTestId('launcher')).toBeVisible();
  expect(await page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);

  await openApp(page, 'Calculator');
  await page.getByLabel('7', { exact: true }).click();
  await expect(page.getByTestId('calc-expr')).toHaveText('7');
});

test('every precached URL is served from the cache when offline', async ({ page, context }) => {
  await page.goto('/?lock=0');
  await page.evaluate(() => navigator.serviceWorker.ready.then(() => undefined));
  await context.setOffline(true);
  await page.reload();

  const missing = await page.evaluate(async () => {
    const keys = await caches.keys();
    const urls: string[] = [];
    for (const k of keys) {
      for (const req of await (await caches.open(k)).keys()) urls.push(req.url);
    }
    const failed: string[] = [];
    for (const key of urls) {
      // Workbox stores unhashed files under `?__WB_REVISION__=…`; pages request them without it.
      const url = new URL(key);
      url.searchParams.delete('__WB_REVISION__');
      const res = await fetch(url).catch(() => null);
      if (!res?.ok) failed.push(url.href);
    }
    return { count: urls.length, failed };
  });
  expect(missing.count).toBeGreaterThan(20);
  expect(missing.failed).toEqual([]);
});
