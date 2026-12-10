/// <reference lib="dom" />
import { expect, test } from '@playwright/test';
import { finishChatterMotion, openApp } from './helpers';

test('pulling up at the newest photo activates Vanish without opening the photo', async ({
  page,
  browserName,
}) => {
  await page.setViewportSize({ width: 360, height: 840 });
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  await page.getByLabel('menu', { exact: true }).click();
  await page.getByRole('switch', { name: 'Vanish mode' }).click();
  await page.getByLabel('chats', { exact: true }).click();
  await page.getByTestId('chat-row-auntie').click();
  await finishChatterMotion(page);
  await expect(page.getByRole('button', { name: 'Open photo' })).toBeVisible();

  const viewport = page.getByTestId('thread');
  await expect(viewport).toHaveAttribute('data-vanish-pull', 'true');
  const bounds = (await viewport.boundingBox())!;
  const x = bounds.x + bounds.width / 2;
  const y = bounds.y + bounds.height - 6;
  if (browserName === 'chromium') {
    const pointer = await page.context().newCDPSession(page);
    await pointer.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
    for (const offset of [-15, -36, -72, -118]) {
      await pointer.send('Input.dispatchTouchEvent', {
        type: 'touchMove',
        touchPoints: [{ x, y: y + offset }],
      });
    }
    await pointer.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.mouse.move(x, y);
    await page.mouse.down();
    await page.mouse.move(x, y - 118, { steps: 6 });
    await page.mouse.up();
  }

  await expect(page.getByText('Seen messages disappear when you leave this chat.')).toBeVisible();
  await expect(page.getByTestId('photo-viewer')).toHaveCount(0);
});
