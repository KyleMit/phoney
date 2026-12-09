import { expect, type Page } from '@playwright/test';

/** Taps an app icon on the home screen (grid or dock) and waits until the app is in front. */
export async function openApp(page: Page, name: string) {
  await page.getByTestId('launcher').getByText(name, { exact: true }).click();
  const id = name.toLowerCase().replace(/\s+/g, '');
  await expect(page.locator(`[data-app-layer="${id}"]`)).toHaveAttribute('aria-hidden', 'false');
  await expect(page.getByTestId('launcher')).toHaveAttribute('aria-hidden', 'true');
}

export async function pressNav(page: Page, button: 'Back' | 'Home' | 'Recents') {
  await page.getByTestId('nav').getByLabel(button).click();
}

/** Fails the test on uncaught page errors and console errors. */
export function failOnPageErrors(page: Page) {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text());
  });
  return () => expect(errors).toEqual([]);
}
