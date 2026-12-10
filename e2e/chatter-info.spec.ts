/// <reference lib="dom" />
import { expect, test } from '@playwright/test';
import { finishChatterMotion, openApp, pressNav } from './helpers';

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

for (const cover of ['Home', 'a call']) {
  test(`a vanishing reply received behind ${cover} waits until it is visible in the thread`, async ({
    page,
  }) => {
    await page.addInitScript(() => {
      Math.random = () => 0.99;
    });
    await page.clock.install();
    await page.goto('/?lock=0');
    await openApp(page, 'Chatter');
    await page.getByLabel('menu', { exact: true }).click();
    await page.getByRole('switch', { name: 'Vanish mode' }).click();
    await page.getByLabel('chats', { exact: true }).click();
    await page.getByTestId('chat-row-dad').click();
    await finishChatterMotion(page);
    await page.getByRole('button', { name: 'Info', exact: true }).tap();
    await page.getByRole('button', { name: /Disappearing messages/ }).tap();
    await page.getByTestId('composer-field').tap();
    const keyboard = page.getByTestId('keyboard');
    for (const key of ['h', 'i']) await keyboard.locator(`[data-k="${key}"]`).tap();
    await page.getByTestId('composer').getByRole('button', { name: 'Send', exact: true }).tap();
    const callScreen = page.getByTestId('call-screen');
    if (cover === 'Home') {
      await pressNav(page, 'Home');
    } else {
      await page.getByLabel('Call', { exact: true }).tap();
      await expect(callScreen).toBeVisible();
    }
    await page.clock.runFor(5_000);

    const saved = () =>
      page.evaluate(() => {
        const dad = JSON.parse(localStorage.getItem('phoney:chatter.threads')!).d.dad;
        const reply = dad.msgs.findLast(
          (msg: { from: string; vanishing?: boolean }) => msg.from === 'them' && msg.vanishing,
        );
        return { id: reply?.id, readId: dad.vanishReadId, unread: dad.unread };
      });
    await expect.poll(saved).toMatchObject({ id: expect.any(Number), unread: cover === 'Home' });
    const initial = await saved();
    expect(initial.readId).not.toBe(initial.id);
    if (cover === 'Home') {
      await openApp(page, 'Chatter');
    } else {
      await callScreen.getByLabel('End call').tap();
      await expect(callScreen).toHaveCount(0);
    }
    await expect(page.locator(`[data-msg-id="${initial.id}"]`)).toBeInViewport();
    await expect.poll(saved).toMatchObject({ readId: initial.id, unread: false });
    await pressNav(page, 'Back');
    await expect.poll(async () => (await saved()).id).toBeUndefined();
  });
}
