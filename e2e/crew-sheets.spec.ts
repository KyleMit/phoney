/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { openApp } from './helpers';

async function swipeVertically(page: Page, browserName: string, x: number, y: number, dy: number) {
  if (browserName !== 'chromium') {
    // Playwright's WebKit runner does not expose touch drag input.
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y + dy, { steps: 8 });
    await page.mouse.up();
    return;
  }
  const input = await page.context().newCDPSession(page);
  try {
    await input.send('Input.dispatchTouchEvent', {
      type: 'touchStart',
      touchPoints: [{ x, y }],
    });
    for (let step = 1; step <= 8; step++) {
      await input.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: Math.round(y + (dy * step) / 8) }],
      });
    }
    await input.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } finally {
    await input.detach();
  }
}

test('a narrow Crew sheet keeps its list scrollable and dismisses with a downward pull from the top', async ({
  browserName,
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 640 });
  await page.addInitScript(() => {
    localStorage.setItem(
      'phoney:crew.channels',
      JSON.stringify({
        v: 1,
        d: Array.from({ length: 15 }, (_, i) => ({ id: `dinos-${i}`, created: '9:00 AM' })),
      }),
    );
  });
  await page.goto('/?lock=0&sounds=0');
  await openApp(page, 'Crew');
  const compose = page.getByLabel('New message', { exact: true });
  const sheet = page.getByRole('dialog', { name: 'New message to…' });
  const content = sheet.getByTestId('crew-sheet-content');
  const keyboard = page.getByTestId('keyboard');
  const openCompose = async () => {
    await compose.click();
    await expect(sheet).toBeVisible();
    await expect
      .poll(() =>
        sheet.evaluate((el) => el.getAnimations().every((a) => a.playState !== 'running')),
      )
      .toBe(true);
  };

  await openCompose();
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  const box = (await content.boundingBox())!;
  const x = Math.round(box.x + box.width / 2);
  const y = Math.round(box.y + 100);
  if (browserName === 'chromium') {
    await swipeVertically(page, browserName, x, y, -75);
    await expect.poll(() => content.evaluate((el) => el.scrollTop)).toBeGreaterThan(15);
  }

  await content.evaluate((el) => {
    el.scrollTop = 120;
  });
  await expect(content).toHaveAttribute('data-pan', 'scroll');
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y + 180, { steps: 8 });
  await page.mouse.up();
  await expect(sheet).toBeVisible();

  // Reopen to start at the top without any momentum from the earlier flick.
  await page.getByTestId('nav').getByLabel('Back').click();
  await expect(page.getByTestId('crew-sheet')).toHaveCount(0);
  await openCompose();
  await expect(content).toHaveAttribute('data-pan', 'top');
  await swipeVertically(page, browserName, x, y, 180);
  await expect(page.getByTestId('crew-sheet')).toHaveCount(0);

  await openCompose();
  await sheet.getByRole('button', { name: 'Fox', exact: true }).tap();
  await expect(page.getByTestId('crew-sheet')).toHaveCount(0);
  await expect(keyboard).toHaveAttribute('aria-hidden', 'false');
});
