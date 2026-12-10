/// <reference lib="dom" />
import { expect, test } from '@playwright/test';
import { openApp, pressNav } from './helpers';

test('all eight shade notifications are reachable and a sideways swipe removes only one', async ({
  browserName,
  page,
}) => {
  await page.clock.install();
  await page.goto('/?sounds=0');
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

  const status = await page.getByTestId('status-bar').boundingBox();
  if (!status) throw new Error('Status bar has no bounds');
  await page.mouse.move(status.x + status.width / 2, status.y + status.height / 2);
  await page.mouse.down();
  await page.mouse.move(status.x + status.width / 2, status.y + 120);
  await page.mouse.up();

  const shade = page.getByTestId('shade');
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
    const input = await page.context().newCDPSession(page);
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    for (let step = 1; step <= 6; step++) {
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: Math.round(y - (bounds.height - 50) * (step / 6)) }],
      });
    }
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    await input.detach();
  } else {
    // Playwright exposes Chromium's native touch stream. WebKit can still verify the list scrolls.
    await page.mouse.move(x, y);
    await page.mouse.wheel(0, 850);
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
});
