import { expect, test, type Page } from '@playwright/test';
import { pressNav } from './helpers';

async function openDrawer(page: Page) {
  await page.getByTestId('launcher').getByText('Apps', { exact: true }).tap();
  const drawer = page.getByTestId('drawer');
  await expect(drawer).toHaveAttribute('aria-hidden', 'false');
  return drawer;
}

test('app search filters the drawer and Enter opens the first match', async ({ page }) => {
  await page.goto('/?lock=0');
  const drawer = await openDrawer(page);
  await drawer.getByRole('button', { name: 'Search apps' }).tap();

  const keyboard = page.getByTestId('keyboard');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'false');
  await expect(page.getByTestId('search')).toHaveCount(0);
  await expect
    .poll(async () => {
      const drawerBox = await drawer.boundingBox();
      const keyboardBox = await keyboard.boundingBox();
      return drawerBox && keyboardBox
        ? Math.abs(drawerBox.y + drawerBox.height - keyboardBox.y)
        : Infinity;
    })
    .toBeLessThan(1);

  await keyboard.locator('[data-k="c"]').tap();
  await expect(drawer.locator('[data-app]')).toHaveText(['Calculator', 'Chatter', 'Clock', 'Crew']);
  await keyboard.locator('[data-k="enter"]').tap();

  await expect(page.locator('[data-app-layer="calculator"]')).toHaveAttribute(
    'aria-hidden',
    'false',
  );
  await expect(drawer).toHaveAttribute('aria-hidden', 'true');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
});

test('drawer search clears, handles no results, and resets after closing', async ({ page }) => {
  await page.goto('/?lock=0');
  const drawer = await openDrawer(page);
  await drawer.getByRole('button', { name: 'Search apps' }).tap();

  const keyboard = page.getByTestId('keyboard');
  const apps = drawer.locator('[data-app]');
  const key = (letter: string) => keyboard.locator(`[data-k="${letter}"]`).tap();
  for (const letter of ['l', 'o', 'g']) await key(letter);
  await expect(apps).toHaveText(['Little Log']);

  await drawer.getByRole('button', { name: 'Clear app search' }).tap();
  await expect(apps).toHaveCount(10);
  await key('z');
  await expect(drawer.getByText('No apps')).toBeVisible();
  await key('enter');
  await expect(drawer).toHaveAttribute('aria-hidden', 'false');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'false');

  await pressNav(page, 'Back');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  await expect(drawer.getByText('No apps')).toBeVisible();
  await pressNav(page, 'Back');
  await expect(drawer).toHaveAttribute('aria-hidden', 'true');

  await openDrawer(page);
  await expect(drawer.getByText('Search apps')).toBeVisible();
  await expect(apps).toHaveCount(10);
});

test('swiping the drawer closed also closes its keyboard', async ({ page }) => {
  await page.goto('/?lock=0');
  const drawer = await openDrawer(page);
  const search = drawer.getByRole('button', { name: 'Search apps' });
  await search.tap();
  const keyboard = page.getByTestId('keyboard');
  await keyboard.locator('[data-k="c"]').tap();

  const pill = await search.boundingBox();
  const drawerBox = await drawer.boundingBox();
  if (!pill || !drawerBox) throw new Error('Drawer has no bounds');
  const x = pill.x + pill.width / 2;
  const y = pill.y + pill.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + drawerBox.height * 0.45, { steps: 6 });
  await page.mouse.up();

  await expect(drawer).toHaveAttribute('aria-hidden', 'true');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  await openDrawer(page);
  await expect(drawer.locator('[data-app]')).toHaveCount(10);
});
