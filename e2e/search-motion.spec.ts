/// <reference lib="dom" />
import { expect, test, type Locator } from '@playwright/test';
import { failOnPageErrors, pressNav } from './helpers';

function pillTopInPhone(pill: Locator) {
  return pill.evaluate((el) => {
    const phone = el.closest<HTMLElement>('[data-screen-label="Phoney"]')!;
    const phoneRect = phone.getBoundingClientRect();
    return (el.getBoundingClientRect().top - phoneRect.top) / (phoneRect.width / phone.offsetWidth);
  });
}

function clipTop(clip: string | null) {
  return Number(clip?.match(/^inset\(([\d.]+)px/)?.[1]);
}

test('all launcher search entry points expand from the measured pill on a scaled, short phone', async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await page.setViewportSize({ width: 360, height: 550 });
  await page.addInitScript(() => {
    new MutationObserver(() => {
      const search = document.querySelector<HTMLElement>('[data-testid="search"]');
      if (search && search.dataset.startClip === undefined) {
        search.dataset.startClip = getComputedStyle(search).clipPath;
      }
    }).observe(document, { childList: true, subtree: true });
  });
  await page.goto('/?lock=0');

  const pill = page.getByTestId('search-pill');
  const search = page.getByTestId('search');
  const keyboard = page.getByTestId('keyboard');
  const expectedTop = await pillTopInPhone(pill);
  expect(expectedTop).toBeLessThan(64);

  for (const label of ['Search', 'Surprise search', 'Voice search']) {
    await pill.getByRole('button', { name: label, exact: true }).tap();
    await expect(search).toHaveAttribute('aria-hidden', 'false');
    const initial = await search.getAttribute('data-start-clip');
    expect(initial).toMatch(/^inset\([\d.]+px .*round 27px\)$/);
    expect(clipTop(initial)).toBeCloseTo(expectedTop, 1);
    await expect(search).toHaveCSS('clip-path', /^inset\(0px(?: round 0px)?\)$/);
    await expect(keyboard).toHaveAttribute('aria-hidden', String(label !== 'Search'));
    if (label === 'Surprise search') await expect(search.getByText('More like this')).toBeVisible();
    if (label === 'Voice search') await expect(search.getByText('Listening…')).toBeVisible();
    await pressNav(page, 'Home');
    await expect(search).toHaveAttribute('inert', '');
    await expect(search).toHaveCount(0);
  }
  noErrors();
});

test('navigation Back closes the keyboard first, then keeps a noninteractive Search through the exit', async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await page.goto('/?lock=0');
  await page.getByRole('button', { name: 'Search', exact: true }).tap();
  const search = page.getByTestId('search');
  const keyboard = page.getByTestId('keyboard');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'false');

  await pressNav(page, 'Back');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  await expect(search).toHaveAttribute('aria-hidden', 'false');
  await expect(search).toHaveCSS('clip-path', /^inset\(0px(?: round 0px)?\)$/);

  // Re-measure the pill after the viewport compresses the launcher gaps.
  const pill = page.getByTestId('search-pill');
  const openTop = await pillTopInPhone(pill);
  await page.setViewportSize({ width: 360, height: 550 });
  await expect.poll(() => pillTopInPhone(pill)).toBeLessThan(openTop - 5);
  const closeTop = await pillTopInPhone(pill);

  await pressNav(page, 'Back');
  await expect(search).toHaveAttribute('aria-hidden', 'true');
  await expect(search).toHaveCSS('pointer-events', 'none');
  await expect(search).toHaveCSS('transition-delay', '0s, 0.38s');
  const exitClip = await search.evaluate((el) =>
    getComputedStyle(el).getPropertyValue('--search-pill-clip'),
  );
  expect(clipTop(exitClip)).toBeCloseTo(closeTop, 1);
  await expect(search).toHaveCount(0);
  noErrors();
});

test('reopening during a voice Search exit keeps the new Search and its keyboard', async ({
  page,
}) => {
  const noErrors = failOnPageErrors(page);
  await page.clock.install();
  await page.goto('/?lock=0');
  const pill = page.getByTestId('search-pill');
  const search = page.getByTestId('search');
  const keyboard = page.getByTestId('keyboard');

  await pill.getByRole('button', { name: 'Voice search' }).tap();
  await expect(search.getByText('Listening…')).toBeVisible();
  await search.getByRole('button', { name: 'Close search' }).tap();
  await expect(search).toHaveAttribute('inert', '');
  await pill.getByRole('button', { name: 'Search', exact: true }).tap();
  await expect(keyboard).toHaveAttribute('aria-hidden', 'false');
  await keyboard.locator('[data-k="c"]').tap();

  // Pass both the old exit fallback and the original voice completion.
  await page.clock.fastForward(2_000);
  await expect(search).toHaveAttribute('aria-hidden', 'false');
  await expect(search.getByText(/^c$/i)).toBeVisible();
  await expect(keyboard).toHaveAttribute('aria-hidden', 'false');

  await search.getByRole('button', { name: 'Close search' }).tap();
  await expect(search).toHaveAttribute('inert', '');
  await expect(keyboard).toHaveAttribute('aria-hidden', 'true');
  await expect(search).toHaveCount(0);
  noErrors();
});
