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
