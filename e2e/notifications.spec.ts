/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { openApp, pressNav } from './helpers';

async function openShade(page: Page) {
  const status = await page.getByTestId('status-bar').boundingBox();
  const shade = page.getByTestId('shade');
  const shadeBox = await shade.boundingBox();
  if (!status || !shadeBox) throw new Error('Shade or status bar has no bounds');
  const y = status.y + status.height / 2;
  await page.mouse.move(status.x + status.width / 2, y);
  await page.mouse.down();
  await page.mouse.move(status.x + status.width / 2, y + shadeBox.height * 0.45);
  await page.mouse.up();

  await expect(shade).toHaveAttribute('aria-hidden', 'false');
  await expect
    .poll(() =>
      shade.evaluate((el) =>
        el.getAnimations().every((animation) => animation.playState !== 'running'),
      ),
    )
    .toBe(true);
  return shade;
}

async function touchSwipeUp(page: Page, x: number, y: number, distance: number) {
  const input = await page.context().newCDPSession(page);
  try {
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    for (let step = 1; step <= 6; step++) {
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: Math.round(y - distance * (step / 6)) }],
      });
    }
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await input.detach();
  }
}

test('all eight shade notifications are reachable and a sideways swipe removes only one', async ({
  browserName,
  page,
}) => {
  await page.clock.install();
  await page.goto('/?lock=0&sounds=0');
  for (let count = 0; count < 8; count++) {
    await openApp(page, 'Clock');
    if (count === 0) {
      await page.getByLabel('1', { exact: true }).click();
      await page.getByText('Start', { exact: true }).click();
    } else {
      await page.getByLabel('Restart', { exact: true }).click();
    }
    await pressNav(page, 'Home');
    await page.clock.fastForward(60_100);
  }

  const shade = await openShade(page);
  const list = shade.getByRole('region', { name: 'Notifications' });
  const timestamps = list.getByText(/^Clock · /);
  await expect(timestamps).toHaveCount(8);
  await expect(list).toHaveCSS('touch-action', 'pan-y');
  const fadedEdge = (edge: 'top' | 'bottom') =>
    list.evaluate(
      (el, name) => getComputedStyle(el).getPropertyValue(`--notifs-${name}-edge`),
      edge,
    );
  await expect.poll(() => fadedEdge('top')).toBe('');
  await expect.poll(() => fadedEdge('bottom')).toBe('transparent');
  const before = await timestamps.allTextContents();
  const oldest = timestamps.last();

  const bounds = await list.boundingBox();
  if (!bounds) throw new Error('Notification list has no bounds');
  const x = Math.round(bounds.x + bounds.width / 2);
  const y = Math.round(bounds.y + bounds.height - 28);
  if (browserName === 'chromium') {
    await touchSwipeUp(page, x, y, bounds.height - 50);
  } else {
    // Mobile WebKit lacks a native swipe or wheel API in Playwright.
    await list.evaluate((el) => {
      el.scrollTop = el.scrollHeight;
    });
  }

  await expect(oldest).toBeInViewport({ ratio: 1 });
  await expect.poll(() => fadedEdge('top')).toBe('transparent');
  await expect.poll(() => fadedEdge('bottom')).toBe('');
  await expect(shade).toHaveAttribute('aria-hidden', 'false');
  const note = await oldest.boundingBox();
  if (!note) throw new Error('Oldest notification has no bounds');
  const yNote = note.y + note.height / 2;
  await page.mouse.move(bounds.x + bounds.width * 0.25, yNote);
  await page.mouse.down();
  await page.mouse.move(bounds.x + bounds.width * 0.8, yNote, { steps: 6 });
  await page.mouse.up();

  await expect(timestamps).toHaveCount(7);
  expect(await timestamps.allTextContents()).toEqual(before.slice(0, -1));
  await expect(shade).toHaveAttribute('aria-hidden', 'false');
  if (browserName === 'chromium') {
    const shadeBox = await shade.boundingBox();
    if (!shadeBox) throw new Error('Shade has no bounds');
    // The list can still scroll. The real side gutter always starts a shade close gesture.
    await touchSwipeUp(
      page,
      Math.round(shadeBox.x + 5),
      Math.round(shadeBox.y + shadeBox.height * 0.7),
      shadeBox.height * 0.45,
    );
    await expect(shade).toHaveAttribute('aria-hidden', 'true');
  }
});

test('a swipe up from the empty notification list closes the shade', async ({
  browserName,
  page,
}) => {
  await page.goto('/?lock=0&sounds=0');
  const shade = await openShade(page);
  const list = shade.getByRole('region', { name: 'Notifications' });
  await expect(list.getByText('No notifications')).toBeVisible();
  await expect(list).toHaveCSS('touch-action', 'none');
  const bounds = await list.boundingBox();
  const shadeBox = await shade.boundingBox();
  if (!bounds || !shadeBox) throw new Error('Shade or notification list has no bounds');
  const x = Math.round(bounds.x + bounds.width / 2);
  const y = Math.round(bounds.y + bounds.height / 2);
  const distance = shadeBox.height * 0.45;
  if (browserName === 'chromium') {
    await touchSwipeUp(page, x, y, distance);
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - distance, { steps: 6 });
    await page.mouse.up();
  }

  await expect(shade).toHaveAttribute('aria-hidden', 'true');
});
