/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { openApp, pressNav } from './helpers';

async function openShade(page: Page) {
  const status = await page.getByTestId('status-bar').boundingBox();
  const shade = page.getByTestId('shade');
  const box = await shade.boundingBox();
  if (!status || !box) throw new Error('Status bar or shade has no bounds');
  const x = status.x + status.width / 2;
  const y = status.y + status.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + box.height * 0.45);
  await page.mouse.up();
  await expect(shade).toHaveAttribute('aria-hidden', 'false');
  return shade;
}

test('a heads-up follows its swipe, stays in the shade, and the next card opens on tap', async ({
  browserName,
  page,
}) => {
  await page.clock.install();
  await page.goto('/?sounds=0&lock=0');
  await openApp(page, 'Clock');
  await page.getByLabel('1', { exact: true }).click();
  await page.getByText('Start', { exact: true }).click();
  await pressNav(page, 'Home');
  await page.clock.fastForward(60_100);

  const headsUp = page.getByTestId('heads-up');
  await expect(headsUp).toBeVisible();
  await expect.poll(() => headsUp.evaluate((el) => el.getAnimations().length)).toBe(0);
  const bounds = await headsUp.boundingBox();
  if (!bounds) throw new Error('Heads-up has no bounds');
  const x = Math.round(bounds.x + bounds.width / 2);
  const y = Math.round(bounds.y + bounds.height * 0.66);
  const expectDragged = () =>
    expect
      .poll(() =>
        headsUp.evaluate((el) => parseFloat(getComputedStyle(el).getPropertyValue('--heads-up-y'))),
      )
      .toBeLessThan(-45);
  if (browserName === 'chromium') {
    const input = await page.context().newCDPSession(page);
    try {
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y }],
      });
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: y - 50 }],
      });
      await expectDragged();
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally {
      await input.detach();
    }
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 50);
    await expectDragged();
    await page.mouse.up();
  }

  await expect(headsUp).toHaveAttribute('aria-hidden', 'true');
  await expect(headsUp).toHaveCSS('transition-duration', '0.3s, 0.3s');
  await expect(headsUp).toHaveCount(0);
  await expect(page.getByTestId('launcher')).toHaveAttribute('aria-hidden', 'false');

  const shade = await openShade(page);
  const entries = shade.getByRole('region', { name: 'Notifications' }).getByText(/^Clock · /);
  await expect(entries).toHaveCount(1);
  await pressNav(page, 'Back');

  await openApp(page, 'Clock');
  await page.getByLabel('Restart', { exact: true }).click();
  await pressNav(page, 'Home');
  await page.clock.fastForward(60_100);
  await headsUp.tap();
  await expect(page.locator('[data-app-layer="clock"]')).toHaveAttribute('aria-hidden', 'false');
  await expect(headsUp).toHaveCount(0);
});
