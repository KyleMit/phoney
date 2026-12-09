/// <reference lib="dom" />
// page.evaluate() callbacks run in the browser.
import { expect, test } from '@playwright/test';
import { failOnPageErrors, openApp, pressNav } from './helpers';

test('home screen, an app, recents and back', async ({ page }) => {
  const noErrors = failOnPageErrors(page);
  await page.goto('/');
  await expect(page.getByTestId('launcher')).toBeVisible();
  await expect(page.getByTestId('nav')).toBeVisible();

  await openApp(page, 'Calculator');
  for (const key of ['2', '+', '3', '=']) await page.getByLabel(key, { exact: true }).click();
  await expect(page.getByTestId('calc-expr')).toHaveText('5');

  await pressNav(page, 'Recents');
  await expect(page.getByTestId('recents')).toBeVisible();
  await pressNav(page, 'Back');
  await expect(page.getByTestId('recents')).toBeHidden();

  await pressNav(page, 'Home');
  await expect(page.getByTestId('launcher')).toHaveAttribute('aria-hidden', 'false');

  // The app kept its state in the background.
  await openApp(page, 'Calculator');
  await expect(page.getByTestId('calc-expr')).toHaveText('5');
  noErrors();
});

const APPS = [
  'Phone',
  'Chatter',
  'Calculator',
  'Clock',
  'Files',
  'Mochi',
  'Little Log',
  'Puzzles',
  'Crew',
  'Hubbub',
];

test('every app opens and goes home cleanly', async ({ page }) => {
  const noErrors = failOnPageErrors(page);
  await page.goto('/');
  // Ten apps also passes the 7-app limit, so the oldest ones are closed on the way.
  for (const name of APPS) {
    await openApp(page, name);
    await pressNav(page, 'Home');
    await expect(page.getByTestId('launcher')).toHaveAttribute('aria-hidden', 'false');
  }
  // The phone screen fills the viewport and was never scrolled out of place.
  const fit = await page.evaluate(() => {
    const phone = document.querySelector<HTMLElement>('[data-screen-label=Phoney]')!;
    const r = phone.getBoundingClientRect();
    return {
      w: Math.round(r.width),
      h: Math.round(r.height),
      vw: innerWidth,
      vh: innerHeight,
      top: phone.scrollTop,
    };
  });
  expect(fit).toEqual({ w: fit.vw, h: fit.vh, vw: fit.vw, vh: fit.vh, top: 0 });
  noErrors();
});

test('search opens the pretend keyboard', async ({ page }) => {
  const noErrors = failOnPageErrors(page);
  await page.goto('/');
  await page.getByText('Search', { exact: true }).click();
  await expect(page.getByTestId('search')).toBeVisible();
  await expect(page.getByTestId('keyboard')).toHaveAttribute('aria-hidden', 'false');
  await pressNav(page, 'Back');
  await expect(page.getByTestId('keyboard')).toHaveAttribute('aria-hidden', 'true');
  noErrors();
});

test('the page cannot be zoomed or text-selected', async ({ page }) => {
  await page.goto('/');
  const viewport = await page.locator('meta[name=viewport]').getAttribute('content');
  expect(viewport).toContain('user-scalable=no');
  const userSelect = await page.evaluate(() => getComputedStyle(document.body).userSelect);
  expect(userSelect).toBe('none');
});

test('the installed Android app stays in standalone mode on tap', async ({ page, browserName }) => {
  test.skip(browserName !== 'chromium', 'Android Chrome installed display mode');
  await page.addInitScript(() => {
    const matchMedia = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      matchMedia(query.includes('(display-mode: standalone)') ? 'all' : query);
    Object.defineProperty(screen, 'height', { get: () => innerHeight + 36 });
  });
  await page.goto('/');

  const manifestUrl = await page
    .locator('link[rel=manifest]')
    .evaluate((link: HTMLLinkElement) => link.href);
  const response = await page.request.get(manifestUrl);
  await expect(response).toBeOK();
  const manifest = await response.json();
  expect(manifest.display).toBe('standalone');
  expect(manifest.display_override ?? []).not.toContain('fullscreen');

  await openApp(page, 'Calculator');
  expect(await page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await expect(page.getByTestId('nav')).toBeVisible();
  await page.evaluate(() => history.back());
  await expect(page.getByTestId('launcher')).toHaveAttribute('aria-hidden', 'false');
});

test('an installed Android app recovers a short fullscreen viewport on tap', async ({
  page,
  browserName,
}) => {
  test.skip(browserName !== 'chromium', 'Android Chrome fullscreen recovery');
  await page.setViewportSize({ width: 384, height: 832 });
  await page.addInitScript(() => {
    const matchMedia = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      matchMedia(query === '(display-mode: fullscreen)' ? 'all' : query);
    Object.defineProperty(screen, 'height', {
      get: () => innerHeight + Number(document.documentElement.dataset.testViewportGap ?? 0),
    });
  });
  await page.goto('/');
  await expect(page.getByTestId('status-bar')).toBeVisible();

  await openApp(page, 'Calculator');
  expect(await page.evaluate(() => !!document.fullscreenElement)).toBe(false);
  await pressNav(page, 'Home');

  await page.evaluate(() => {
    document.documentElement.dataset.testViewportGap = '36';
  });
  await openApp(page, 'Calculator');
  await expect
    .poll(() => page.evaluate(() => document.fullscreenElement === document.documentElement))
    .toBe(true);

  const cutout = 35;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setSafeAreaInsetsOverride', { insets: { top: cutout } });

  const statusBar = page.getByTestId('status-bar');
  await expect
    .poll(async () => {
      const box = await statusBar.boundingBox();
      return box && [Math.round(Math.abs(box.y)), Math.round(box.y + box.height)];
    })
    .toEqual([0, cutout]);

  await pressNav(page, 'Home');
  const barHeight = await statusBar.evaluate((el) => getComputedStyle(el).height);
  await expect(page.getByTestId('launcher')).toHaveCSS('padding-top', barHeight);
});
