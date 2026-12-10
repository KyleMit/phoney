/// <reference lib="dom" />
import { expect, test, type Locator, type Page } from '@playwright/test';
import { finishChatterMotion, openApp } from './helpers';

async function openMom(page: Page) {
  await page.goto('/?lock=0');
  await openApp(page, 'Chatter');
  await page.getByTestId('chat-row-mom').click();
  await finishChatterMotion(page);
}

async function hold(page: Page, target: Locator) {
  // The shell keyboard is animating the scroller's height. A locator action
  // waits for the actual target to finish moving before beginning the hold.
  await target.click({ delay: 450 });
  await expect(page.getByRole('dialog', { name: 'React to message' })).toBeVisible();
}

test('tap reveals send time and a held reaction picker fits above the keyboard', async ({
  page,
}) => {
  await openMom(page);
  const thread = page.getByTestId('thread');
  const message = thread.getByText('Yes!! We went down the big slide', { exact: true });
  await message.click();
  await expect(thread.getByTestId('bubble-time')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'React to message' })).toHaveCount(0);

  await page.getByTestId('composer-field').click();
  await expect(page.getByTestId('keyboard')).toHaveAttribute('aria-hidden', 'false');
  await hold(page, message);
  const picker = page.getByRole('dialog', { name: 'React to message' });
  const view = (await thread.boundingBox())!;
  const rect = (await picker.boundingBox())!;
  expect(rect.y).toBeGreaterThanOrEqual(view.y);
  expect(rect.y + rect.height).toBeLessThanOrEqual(view.y + view.height);
  await picker.getByRole('button', { name: '😮', exact: true }).click();
  await expect(picker).toHaveCount(0);

  await thread.getByRole('button', { name: 'Show 2 reactions' }).click();
  const people = page.getByRole('dialog', { name: 'Reactions', exact: true });
  await expect(people).toContainText('Mommy');
  await people.getByRole('button', { name: 'Remove your 😮 reaction' }).click();
  await expect(thread.getByRole('button', { name: 'Show 1 reaction' })).toHaveText('💜');
});

test('swiping a bubble selects it as a reply and opening the quote shows its time', async ({
  page,
}) => {
  await openMom(page);
  const thread = page.getByTestId('thread');
  const source = thread.getByText('Good morning sunshine ☀️', { exact: true });
  const { x, y, width, height } = (await source.boundingBox())!;
  await page.mouse.move(x + width / 2, y + height / 2);
  await page.mouse.down();
  await page.mouse.move(x + width / 2 + 65, y + height / 2, { steps: 6 });
  await page.mouse.up();
  await expect(page.getByText('Replying to Mommy')).toBeVisible();

  await page.getByLabel('Quick reaction').click();
  await expect(page.getByText('Replying to Mommy')).toHaveCount(0);
  await thread.getByRole('button', { name: /Good morning sunshine/ }).click();
  await expect(thread.getByTestId('bubble-time')).toBeVisible();
});

test('an outside touch only dismisses the reaction picker', async ({ page }) => {
  await openMom(page);
  const message = page.getByTestId('thread').getByText('Yes!! We went down the big slide', {
    exact: true,
  });
  const info = page.getByLabel('Info', { exact: true });
  const effects = page.getByLabel('Effects', { exact: true });

  for (const control of [info, effects]) {
    const box = (await control.boundingBox())!;
    await hold(page, message);
    await page.touchscreen.tap(box.x + box.width / 2, box.y + box.height / 2);
    await expect(page.getByTestId('reaction-scrim')).toHaveCount(0);
    await expect(page.getByTestId('info-sheet')).toHaveCount(0);
    await expect(page.getByText('Balloons', { exact: true })).toHaveCount(0);
  }
});

test('the full emoji keyboard reacts only while the picker is open', async ({ page }) => {
  await openMom(page);
  const thread = page.getByTestId('thread');
  const message = thread.getByText('Yes!! We went down the big slide', { exact: true });
  const keyboard = page.getByTestId('keyboard');
  const openEmoji = async () => {
    await hold(page, message);
    await page.getByRole('button', { name: 'More reactions' }).tap();
    await expect(keyboard).toHaveAttribute('aria-hidden', 'false');
    await expect(keyboard.getByText('🌞', { exact: true })).toBeVisible();
  };

  await openEmoji();
  await page.getByTestId('reaction-scrim').tap({ position: { x: 8, y: 48 } });
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  await expect(thread.getByRole('button', { name: 'Show 1 reaction' })).toHaveText('💜');

  await openEmoji();
  await keyboard.getByText('🌞', { exact: true }).tap();
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  await expect(thread.getByRole('button', { name: 'Show 2 reactions' })).toContainText('🌞');
});

async function seedLongThread(page: Page) {
  await page.addInitScript(() => {
    const now = Date.now();
    localStorage.setItem(
      'phoney:chatter.threads',
      JSON.stringify({
        v: 2,
        d: {
          mom: {
            theme: 'classic',
            quick: '👍',
            time: '8:02 AM',
            ts: now,
            unread: false,
            pinned: true,
            archived: false,
            vanish: false,
            deliveredId: 0,
            seenId: 0,
            msgs: Array.from({ length: 55 }, (_, index) => ({
              id: index + 1,
              at: now - (55 - index) * 1_000,
              type: 'text',
              from: 'me',
              who: null,
              reacts: {},
              text: `Example ${index + 1}`,
            })),
          },
        },
      }),
    );
  });
}

test('keyboard reflow keeps the emoji picker open in a long timeline', async ({ page }) => {
  await seedLongThread(page);
  await openMom(page);
  const thread = page.getByTestId('thread');
  const message = await thread.evaluate((view) => {
    const middle = view.getBoundingClientRect().top + view.clientHeight * 0.4;
    const rows = Array.from(view.querySelectorAll<HTMLElement>('[data-msg-id]'));
    return rows.find((row) => row.getBoundingClientRect().top > middle)?.dataset.msgId;
  });

  const row = thread.locator(`[data-msg-id="${message}"]`);
  await hold(page, row.locator('[data-msg-anchor]'));
  await page.getByRole('button', { name: 'More reactions' }).tap();
  const keyboard = page.getByTestId('keyboard');
  await keyboard.getByText('🌞', { exact: true }).tap();
  await expect(row.getByRole('button', { name: 'Show 1 reaction' })).toHaveText('🌞');
});

test('outgoing gradients stay pinned to the viewport while the list scrolls', async ({ page }) => {
  await seedLongThread(page);
  await openMom(page);
  const thread = page.getByTestId('thread');
  const slot = () =>
    thread.evaluate((view) => {
      const bubble = view.querySelector<HTMLElement>('[data-msg-id="48"] [data-bubble-gradient]')!;
      const viewport = view.getBoundingClientRect();
      const scale = viewport.width / (view as HTMLElement).offsetWidth;
      const localTop = (bubble.getBoundingClientRect().top - viewport.top) / scale;
      const style = getComputedStyle(bubble);
      const gradientTop = parseFloat(style.getPropertyValue('--gradient-top'));
      const gradientScroll = parseFloat(style.getPropertyValue('--gradient-scroll'));
      return {
        localTop,
        gradientScroll,
        error: Math.abs(localTop - (gradientTop - gradientScroll)),
      };
    });

  const before = await slot();
  expect(before.error).toBeLessThan(2);
  await thread.evaluate((view) => {
    view.scrollTop = -120;
  });
  await expect.poll(async () => (await slot()).gradientScroll).toBeLessThan(-110);
  const after = await slot();
  expect(after.error).toBeLessThan(2);
  expect(after.localTop - before.localTop).toBeGreaterThan(110);
});
