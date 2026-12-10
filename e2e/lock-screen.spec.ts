/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { openApp, pressNav } from './helpers';

async function unlockWithPointer(page: Page) {
  const lock = page.getByTestId('lock-screen');
  const box = await lock.boundingBox();
  if (!box) throw new Error('Lock screen has no bounds');
  const x = Math.round(box.x + box.width * 0.5);
  const y = Math.round(box.y + box.height * 0.8);
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - box.height * 0.45, { steps: 6 });
  await page.mouse.up();
  await expect(lock).toHaveCount(0);
}

async function background(page: Page, ms: number) {
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'hidden' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
  await page.clock.fastForward(ms);
  await page.evaluate(() => {
    Object.defineProperty(document, 'visibilityState', { configurable: true, value: 'visible' });
    document.dispatchEvent(new Event('visibilitychange'));
  });
}

test('the default lock screen follows an upward drag and unlocks after release', async ({
  page,
  browserName,
}) => {
  await page.goto('/?wallpaper=Night&sounds=0');
  const lock = page.getByRole('dialog', { name: 'Lock screen' });
  await expect(lock.getByText('Swipe up to unlock')).toBeVisible();
  await expect(page.getByTestId('launcher')).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByTestId('status-bar')).toBeVisible();
  for (const button of ['Home', 'Recents', 'Back'] as const) await pressNav(page, button);
  await expect(lock).toBeVisible();
  const box = await lock.boundingBox();
  if (!box) throw new Error('Lock screen has no bounds');
  const x = Math.round(box.x + box.width * 0.5);
  const y = Math.round(box.y + box.height * 0.8);
  const partial = Math.round(y - box.height * 0.2);
  const end = Math.round(y - box.height * 0.45);
  const faded = async () =>
    expect
      .poll(() => lock.evaluate((el) => Number(getComputedStyle(el).opacity)))
      .toBeLessThan(0.9);

  if (browserName === 'chromium') {
    const input = await page.context().newCDPSession(page);
    try {
      await input.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: partial }],
      });
      await faded();
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: end }],
      });
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally {
      await input.detach();
    }
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, partial, { steps: 4 });
    await faded();
    await page.mouse.move(x, end, { steps: 4 });
    await page.mouse.up();
  }
  await expect(page.getByTestId('lock-screen')).toHaveCount(0);
  await expect(page.getByTestId('launcher')).toHaveAttribute('aria-hidden', 'false');
});

test('returning after thirty seconds locks the active app and keeps its state', async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    const matchMedia = window.matchMedia.bind(window);
    window.matchMedia = (query) =>
      matchMedia(
        query === '(display-mode: fullscreen), (display-mode: standalone)' ? 'all' : query,
      );
  });
  await page.goto('/?sounds=0');
  await unlockWithPointer(page);
  await openApp(page, 'Calculator');
  await page.getByLabel('7', { exact: true }).click();
  await background(page, 20_000);
  await expect(page.getByTestId('lock-screen')).toHaveCount(0);
  await background(page, 30_000);
  await expect(page.getByRole('dialog', { name: 'Lock screen' })).toBeVisible();
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        window.addEventListener('popstate', () => resolve(), { once: true });
        history.back();
      }),
  );
  for (const button of ['Home', 'Recents', 'Back'] as const) await pressNav(page, button);
  await expect(page.getByTestId('recents')).toHaveCount(0);
  await unlockWithPointer(page);
  await expect(page.getByTestId('calc-expr')).toHaveText('7');
  await expect(page.locator('[data-app-layer="calculator"]')).toHaveAttribute(
    'aria-hidden',
    'false',
  );
});

test('the lock opt-out persists across a return from the background', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?lock=0&sounds=0');
  await openApp(page, 'Calculator');
  await background(page, 35_000);
  await expect(page.getByTestId('lock-screen')).toHaveCount(0);
  await expect(page.locator('[data-app-layer="calculator"]')).toHaveAttribute(
    'aria-hidden',
    'false',
  );
});

test('the shade stays available on a locked phone without the simulated status bar', async ({
  browserName,
  page,
}) => {
  await page.goto('/?statusBar=0&sounds=0');
  const lock = page.getByTestId('lock-screen');
  const bounds = await lock.boundingBox();
  if (!bounds) throw new Error('Lock screen has no bounds');
  const x = Math.round(bounds.x + bounds.width / 2);
  const start = Math.round(bounds.y + 12);
  const end = Math.round(bounds.y + bounds.height * 0.5);
  if (browserName === 'chromium') {
    const input = await page.context().newCDPSession(page);
    try {
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchStart',
        touchPoints: [{ x, y: start }],
      });
      for (let step = 1; step <= 8; step++) {
        await input.send('Input.dispatchTouchEvent', {
          type: 'touchMove',
          touchPoints: [{ x, y: Math.round(start + ((end - start) * step) / 8) }],
        });
      }
      await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
    } finally {
      await input.detach();
    }
  } else {
    await page.mouse.move(x, start);
    await page.mouse.down();
    await page.mouse.move(x, end, { steps: 8 });
    await page.mouse.up();
  }
  const shade = page.getByTestId('shade');
  await expect(shade).toHaveAttribute('aria-hidden', 'false');
  await pressNav(page, 'Back');
  await expect(shade).toHaveAttribute('aria-hidden', 'false');
  const scrim = page.getByTestId('shade-scrim');
  await scrim.click({ position: { x: 5, y: bounds.height * 0.86 } });
  await expect(shade).toHaveAttribute('aria-hidden', 'true');
  await expect(lock).toBeVisible();
});

test('a Clock notice arrives while locked and opens Clock when tapped', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?sounds=0');
  await unlockWithPointer(page);
  await openApp(page, 'Clock');
  for (const digit of ['1', '0', '0']) await page.getByLabel(digit, { exact: true }).click();
  await page.getByText('Start', { exact: true }).click();
  await background(page, 30_000);
  const lock = page.getByTestId('lock-screen');
  await expect(lock).toBeVisible();
  await page.clock.fastForward(30_500);
  await expect(lock.getByRole('button', { name: /Time’s up/ })).toBeVisible();
  await expect(page.getByTestId('heads-up')).toBeVisible();
  await page.clock.fastForward(5_000);
  await expect(page.getByTestId('heads-up')).toHaveCount(0);
  await lock.getByRole('button', { name: /Time’s up/ }).tap();
  await expect(lock).toHaveCount(0);
  await expect(page.getByTestId('timer-remain')).toHaveText('Time’s up!');
});

test('lock screen notices keep clear of the swipe prompt at short viewport heights', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/?sounds=0');
  await unlockWithPointer(page);
  for (let count = 0; count < 3; count++) {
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
  await page.clock.fastForward(5_000);
  await background(page, 30_000);
  const lock = page.getByTestId('lock-screen');
  const notices = lock.getByRole('button', { name: /Time’s up/ });
  const hint = lock.getByRole('button', { name: 'Unlock' });

  for (const [width, height, count] of [
    [412, 892, 3],
    [390, 630, 3],
    [360, 550, 2],
  ]) {
    await page.setViewportSize({ width, height });
    await expect(notices).toHaveCount(count);
    await expect
      .poll(async () => {
        const hintBox = await hint.boundingBox();
        const lastCard = await notices.last().boundingBox();
        if (!hintBox || !lastCard) return 0;
        return hintBox.y - (lastCard.y + lastCard.height);
      })
      .toBeGreaterThan(5);
  }
  await page.setViewportSize({ width: 390, height: 630 });
  await expect(notices).toHaveCount(3);
  await notices.last().tap();
  await expect(lock).toHaveCount(0);
  await expect(page.getByTestId('timer-remain')).toHaveText('Time’s up!');
});

test('relocking dismisses an already-open shade and still allows a new shade pull', async ({
  page,
}) => {
  await page.clock.install();
  await page.goto('/?sounds=0');
  await unlockWithPointer(page);
  const status = await page.getByTestId('status-bar').boundingBox();
  if (!status) throw new Error('Status bar has no bounds');
  const pullShade = async () => {
    const x = status.x + status.width / 2;
    const y = status.y + status.height / 2;
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + 400, { steps: 8 });
    await page.mouse.up();
  };
  const shade = page.getByTestId('shade');
  await pullShade();
  await expect(shade).toHaveAttribute('aria-hidden', 'false');
  await background(page, 30_000);
  await expect(page.getByTestId('lock-screen')).toBeVisible();
  await expect(shade).toHaveAttribute('aria-hidden', 'true');
  await pullShade();
  await expect(shade).toHaveAttribute('aria-hidden', 'false');
});

test('an open call remains usable above the lock screen', async ({ page }) => {
  await page.clock.install();
  await page.goto('/?sounds=0');
  await unlockWithPointer(page);
  await openApp(page, 'Phone');
  await page.getByLabel('1', { exact: true }).click();
  await page.getByLabel('Call', { exact: true }).click();
  const call = page.getByTestId('call-screen');
  await expect(call).toBeVisible();
  await background(page, 30_000);
  const lock = page.getByTestId('lock-screen');
  await expect(lock).toBeAttached();
  await pressNav(page, 'Back');
  await call.getByLabel('End call').click();
  await expect(call).toHaveCount(0);
  await expect(lock.getByText('Swipe up to unlock')).toBeVisible();
});
