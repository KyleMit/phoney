/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { finishChatterMotion, openApp, pressNav } from './helpers';

async function openMom(page: Page) {
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  await page.getByTestId('chat-row-mom').click();
  await finishChatterMotion(page);
}

async function sampleFrames(page: Page, action: () => Promise<void>) {
  const sample = page.evaluate(async () => {
    const composer = document.querySelector('[data-testid="composer"]')!;
    const keyboard = document.querySelector('[data-testid="keyboard"]')!;
    const frames: { composerBottom: number; keyboardTop: number }[] = [];
    const start = performance.now();
    do {
      await new Promise(requestAnimationFrame);
      frames.push({
        composerBottom: composer.getBoundingClientRect().bottom,
        keyboardTop: keyboard.getBoundingClientRect().top,
      });
    } while (performance.now() - start < 400);
    return frames;
  });
  await action();
  return sample;
}

test('Chatter rides the keyboard and swaps the tray underneath it', async ({ page }) => {
  await openMom(page);
  const composer = page.getByTestId('composer');
  const field = page.getByTestId('composer-field');
  const tray = page.getByTestId('effects-tray');

  const before = (await composer.boundingBox())!;
  const opening = await sampleFrames(page, () => field.click());
  const keyboardBottom = opening.at(-1)!.composerBottom;
  expect(before.y + before.height - keyboardBottom).toBeGreaterThan(230);
  expect(
    opening.some(
      (f) =>
        f.composerBottom > keyboardBottom + 6 && f.composerBottom < before.y + before.height - 6,
    ),
  ).toBe(true);
  expect(Math.max(...opening.map((f) => Math.abs(f.composerBottom - f.keyboardTop)))).toBeLessThan(
    2,
  );

  const swapping = await sampleFrames(page, () => page.getByLabel('Effects').click());
  expect(
    Math.max(...swapping.map((f) => Math.abs(f.composerBottom - keyboardBottom))),
  ).toBeLessThan(2);
  await expect(tray).toBeVisible();
  await expect(tray.getByRole('button')).toHaveCount(4);
  const balloons = (await tray.getByRole('button', { name: 'Balloons' }).boundingBox())!;
  const dice = (await tray.getByRole('button', { name: 'Dice' }).boundingBox())!;
  expect(Math.abs(balloons.x - dice.x)).toBeLessThan(2);
  expect(dice.y).toBeGreaterThan(balloons.y + 80);

  // Effects tapped before the keyboard has finished covering the open tray.
  await page.evaluate(async () => {
    document.querySelector<HTMLElement>('[data-testid="composer-field"]')?.click();
    await new Promise((resolve) => setTimeout(resolve, 60));
    document.querySelector<HTMLElement>('[aria-label="Effects"]')?.click();
  });
  await expect(page.getByTestId('keyboard')).toHaveAttribute('aria-hidden', 'true');
  await expect(tray).toBeVisible();

  const restoring = await sampleFrames(page, () => field.click());
  expect(
    Math.max(...restoring.map((f) => Math.abs(f.composerBottom - keyboardBottom))),
  ).toBeLessThan(2);
  await expect(tray).toHaveCount(0);

  const closing = await sampleFrames(page, () => pressNav(page, 'Back'));
  expect(Math.max(...closing.map((f) => Math.abs(f.composerBottom - f.keyboardTop)))).toBeLessThan(
    2,
  );
  expect(Math.abs(closing.at(-1)!.composerBottom - (before.y + before.height))).toBeLessThan(2);
});

test('a long thread opens at the newest message and keeps the reading position as replies arrive', async ({
  page,
}) => {
  await page.addInitScript(() => {
    const at = Date.now();
    Math.random = () => 0.99; // Keep the synthetic reply later than the keyboard animation.
    localStorage.setItem(
      'phoney:chatter.threads',
      JSON.stringify({
        v: 2,
        d: {
          mom: {
            theme: 'classic',
            quick: '👍',
            time: '8:02 AM',
            ts: at,
            unread: false,
            pinned: true,
            archived: false,
            vanish: false,
            seenId: 0,
            deliveredId: 0,
            msgs: Array.from({ length: 55 }, (_, i) => ({
              id: i + 1,
              at: at - (55 - i) * 60_000,
              type: 'text',
              from: i % 2 === 0 ? 'them' : 'me',
              who: null,
              reacts: {},
              text: `Test message ${i + 1}`,
            })),
          },
        },
      }),
    );
  });
  await openMom(page);
  const thread = page.getByTestId('thread');
  const scroll = (top: number) =>
    thread.evaluate((el, position) => {
      el.scrollTop = position;
    }, top);
  const scrollTop = () => thread.evaluate((el) => el.scrollTop);
  const sent = () => page.getByLabel('Quick reaction').click();

  await expect(thread.getByText('Test message 55', { exact: true })).toBeInViewport();
  expect(await scrollTop()).toBe(0);
  await scroll(-270);
  await expect.poll(scrollTop).toBeLessThan(-200);
  await sent();
  await expect.poll(scrollTop).toBe(0);

  await scroll(-360);
  await expect.poll(scrollTop).toBeLessThan(-300);
  await sampleFrames(page, () => page.getByTestId('composer-field').click());
  const visibleIndex = await thread.evaluate((el) => {
    const { top, height } = el.getBoundingClientRect();
    return [...el.querySelectorAll('[data-testid="msg"]')].findIndex((row) => {
      const bounds = row.getBoundingClientRect();
      return bounds.top > top && bounds.bottom < top + height / 2;
    });
  });
  expect(visibleIndex).toBeGreaterThanOrEqual(0);
  const readerMessage = thread.getByTestId('msg').nth(visibleIndex);
  await expect(readerMessage).toBeInViewport();
  const before = (await readerMessage.boundingBox())!.y;
  const jump = page.getByRole('button', { name: 'New message' });
  await expect(jump).toBeVisible();
  // WebKit rounds each scroll adjustment to a layout pixel, then scales the phone.
  expect(Math.abs((await readerMessage.boundingBox())!.y - before)).toBeLessThan(4);
  await jump.click();
  await expect.poll(scrollTop).toBe(0);
  await expect(jump).toBeHidden();

  await scroll(-270);
  await expect.poll(scrollTop).toBeLessThan(-200);
  const beforeInfo = await scrollTop();
  const original = await thread.elementHandle();
  await page.getByRole('button', { name: 'Info', exact: true }).tap();
  await expect(page.locator('[data-screen="chat"]')).toHaveAttribute('data-covered', 'true');
  await page.getByTestId('info-sheet').getByRole('button', { name: 'Close', exact: true }).tap();
  await expect(page.getByTestId('info-sheet')).toHaveCount(0);
  expect(
    await original!.evaluate((node) => node === document.querySelector('[data-testid="thread"]')),
  ).toBe(true);
  expect(await scrollTop()).toBeCloseTo(beforeInfo, 0);
});

test('Info pickers release their keyboard and return focus to the thread', async ({ page }) => {
  await openMom(page);
  const info = page.getByRole('button', { name: 'Info', exact: true });
  await info.tap();
  const options = page.getByTestId('info-sheet');
  await options.getByRole('button', { name: /Quick reaction/ }).tap();
  await page.getByRole('button', { name: 'More emoji' }).tap();
  const keyboard = page.getByTestId('keyboard');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'false');
  await page.getByRole('button', { name: 'Dismiss' }).tap({ position: { x: 10, y: 60 } });
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  await expect(page.getByRole('dialog', { name: 'Quick reaction' })).toHaveCount(0);

  await options.getByRole('button', { name: /Theme/ }).tap();
  await page.getByRole('button', { name: 'Cancel', exact: true }).tap();
  await expect(info).toBeFocused();
});

test('a notification replaces the open camera with its new message and keeps the draft', async ({
  page,
}) => {
  await openMom(page);
  await page.getByLabel('Quick reaction').click();
  const field = page.getByTestId('composer-field');
  await field.click();
  await page.getByTestId('keyboard').locator('[data-k=h]').tap();
  await expect(field).toHaveText(/h/i);
  await pressNav(page, 'Back');
  await page.getByLabel('More').click();
  await page.getByLabel('Camera', { exact: true }).click();
  const camera = page.getByTestId('camera');
  await expect(camera).toBeVisible();

  await pressNav(page, 'Home');
  await page.getByTestId('heads-up').getByText('Mommy', { exact: true }).click();
  await expect(camera).toHaveCount(0);
  await expect(field).toHaveText(/h/i);
  await expect(page.getByTestId('msg').last().locator('[data-intent-highlight]')).toBeInViewport();
  await expect(page.getByTestId('keyboard')).toHaveAttribute('aria-hidden', 'true');
});
