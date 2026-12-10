/// <reference lib="dom" />
import { expect, test, type Locator } from '@playwright/test';
import { pressNav } from './helpers';

const iconBounds = (icon: Locator) =>
  icon.evaluate((element) => {
    const phone = element.closest<HTMLElement>('[data-screen-label="Phoney"]')!;
    const box = phone.getBoundingClientRect();
    const rect = element.getBoundingClientRect();
    const scale = box.width / phone.offsetWidth;
    return {
      x: (rect.left - box.left + rect.width / 2) / scale,
      y: (rect.top - box.top + rect.height / 2) / scale,
    };
  });

const layerMotion = (layer: Locator) =>
  layer.evaluate((element) => {
    const el = element as HTMLElement;
    const animation = el.getAnimations().find((item) => item instanceof CSSAnimation);
    return {
      x: parseFloat(el.style.getPropertyValue('--app-icon-x')),
      y: parseFloat(el.style.getPropertyValue('--app-icon-y')),
      outline: el.style.getPropertyValue('--app-icon-clip'),
      duration: animation?.effect?.getTiming().duration,
      size: [el.offsetWidth, el.offsetHeight],
      opacity: getComputedStyle(el).opacity,
    };
  });

test('the app grows from its icon at full layout size and collapses to the remeasured dock icon', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.addInitScript(() => {
    localStorage.setItem(
      'phoney:shell.layout',
      JSON.stringify({
        v: 1,
        d: {
          grid: ['puzzles', 'littlelog', 'mochi', 'hubbub', 'crew', 'files', 'clock', 'phone'],
          dock: ['calculator', 'drawer', 'chatter'],
        },
      }),
    );
  });
  await page.goto('/?lock=0');

  const launcher = page.getByTestId('launcher');
  const icon = launcher.locator('[data-app="calculator"] [data-app-icon]');
  const layer = page.locator('[data-app-layer="calculator"]');
  const start = await iconBounds(icon);
  const closedLayout = (await layerMotion(layer)).size;
  await icon.dispatchEvent('click');
  const opening = await layerMotion(layer);
  expect(opening.x).toBeCloseTo(start.x, 1);
  expect(opening.y).toBeCloseTo(start.y, 1);
  expect(opening.outline).toContain('round 29px');
  expect(opening.duration).toBe(420);
  expect(opening.size).toEqual(closedLayout);

  await expect(layer).toHaveCSS('clip-path', 'none');
  for (const key of ['2', '+', '3', '=']) await page.getByLabel(key, { exact: true }).tap();
  await expect(layer.getByTestId('calc-expr')).toHaveText('5');

  await page.setViewportSize({ width: 360, height: 710 });
  await pressNav(page, 'Back');
  const closing = await layerMotion(layer);
  expect(closing.duration).toBe(580);
  expect(closing.opacity).toBe('1');
  expect(closing.y).toBeLessThan(start.y - 60);
  await expect(layer.locator('[data-app-splash-icon]')).toHaveCSS(
    'animation-play-state',
    'running',
  );
  await expect(layer).toBeHidden();
  const destination = await iconBounds(icon);
  expect(closing.x).toBeCloseTo(destination.x, 1);
  expect(closing.y).toBeCloseTo(destination.y, 1);

  await icon.dispatchEvent('click');
  await pressNav(page, 'Home');
  expect((await layerMotion(layer)).duration).toBe(580);
  await icon.dispatchEvent('click');
  await expect(layer).toHaveAttribute('aria-hidden', 'false');
  await expect(layer).toHaveCSS('clip-path', 'none');
  await expect(layer.getByTestId('calc-expr')).toHaveText('5');
});

test('drawer opens from its own icon and selecting the app in Recents uses ordinary motion', async ({
  page,
}) => {
  await page.goto('/?lock=0');
  await page.getByTestId('launcher').getByText('Apps', { exact: true }).tap();
  const drawer = page.getByTestId('drawer');
  await expect(drawer).toHaveCSS('transform', 'none');
  const icon = drawer.locator('[data-app="mochi"] [data-app-icon]');
  const source = await iconBounds(icon);
  const layer = page.locator('[data-app-layer="mochi"]');
  await icon.dispatchEvent('click');
  const opening = await layerMotion(layer);
  expect(opening.x).toBeCloseTo(source.x, 1);
  expect(opening.y).toBeCloseTo(source.y, 1);

  await pressNav(page, 'Recents');
  const recents = page.getByTestId('recents');
  await expect(recents.getByText('Mochi', { exact: true })).toBeVisible();
  await recents.tap({ position: { x: 150, y: 320 } });
  await expect(layer).toHaveAttribute('aria-hidden', 'false');
  expect((await layerMotion(layer)).outline).toBe('');
  await pressNav(page, 'Home');
  expect((await layerMotion(layer)).outline).toBe('');
  await expect(layer).toBeHidden();
});

test('a previously loaded app still shows its launcher splash for at least 250 ms', async ({
  page,
}) => {
  await page.goto('/?lock=0');
  const icon = page.getByTestId('launcher').locator('[data-app="calculator"] [data-app-icon]');
  const layer = page.locator('[data-app-layer="calculator"]');
  const splash = layer.locator('[data-app-splash]');
  await icon.dispatchEvent('click');
  await expect(layer.getByTestId('calc-expr')).toBeVisible();
  await expect(splash).toHaveCSS('opacity', '0');
  await pressNav(page, 'Home');
  await expect(layer).toBeHidden();

  const now = new Date('2026-03-01T10:00:00Z');
  await page.clock.install({ time: now });
  await page.clock.pauseAt(new Date(now.getTime() + 1000));
  await icon.dispatchEvent('click');
  await expect(splash).toHaveCSS('opacity', '1');
  await expect(splash.locator('[data-app-splash-icon] > div')).toHaveCSS('width', '96px');
  await expect(layer).toHaveCSS('clip-path', 'none');
  const digit = await layer.getByLabel('7', { exact: true }).boundingBox();
  if (!digit) throw new Error('Calculator key has no bounds behind the splash');
  const display = layer.getByTestId('calc-expr');
  const beforeTap = await display.textContent();
  await page.touchscreen.tap(digit.x + digit.width / 2, digit.y + digit.height / 2);
  await expect(display).toHaveText(beforeTap ?? '');
  await page.clock.runFor(249);
  await expect(splash).toHaveCSS('opacity', '1');
  await page.clock.runFor(1);
  await expect(splash).toHaveCSS('pointer-events', 'none');
  await expect(splash).toHaveCSS('opacity', '0');
});
