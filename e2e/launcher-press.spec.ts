/// <reference lib="dom" />
import { expect, test, type Locator, type Page } from '@playwright/test';

async function beginPress(page: Page, target: Locator) {
  const box = await target.boundingBox();
  if (!box) throw new Error('Press target is outside the launcher');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
}

for (const control of ['Search', 'surprise', 'mic']) {
  test(`pressing ${control} highlights and shrinks the launcher search pill`, async ({ page }) => {
    await page.goto('/?lock=0&sounds=0');
    const slot = page.getByTestId('search-pill');
    const pill = slot.locator('[class*="_searchPill_"]');
    const restingInsets = await pill.evaluate((el) => {
      const phone = el.closest<HTMLElement>('[data-screen-label="Phoney"]')!;
      const screen = phone.getBoundingClientRect();
      const rect = el.getBoundingClientRect();
      const scale = screen.width / phone.offsetWidth;
      return [
        (rect.top - screen.top) / scale,
        (rect.right - screen.left) / scale,
        (rect.bottom - screen.top) / scale,
        (rect.left - screen.left) / scale,
      ];
    });
    const target =
      control === 'Search'
        ? pill.getByText('Search')
        : pill.locator('[class*="_pillBtn_"]').nth(control === 'surprise' ? 0 : 1);

    await beginPress(page, target);
    await expect(pill).toHaveCSS('transform', 'matrix(0.985, 0, 0, 0.985, 0, 0)');
    await expect
      .poll(() => pill.evaluate((node) => getComputedStyle(node, '::after').opacity))
      .toBe('1');
    if (control !== 'Search') {
      await expect(target).toHaveCSS('background-color', 'rgba(255, 255, 255, 0.16)');
    }
    await page.mouse.up();
    const search = page.getByTestId('search');
    await expect(search).toBeVisible();
    const clip = await search.evaluate((el) =>
      getComputedStyle(el).getPropertyValue('--search-pill-clip'),
    );
    const insets = Array.from(clip.matchAll(/([\d.]+)px/g), (match) => Number(match[1]));
    expect(insets).toHaveLength(5);
    for (const [index, value] of restingInsets.entries()) {
      expect(insets[index]).toBeCloseTo(value, 1);
    }
  });
}

for (const control of ['weather', 'clock']) {
  test(`pressing ${control} highlights and shrinks the full widget`, async ({ page }) => {
    await page.goto('/?lock=0&sounds=0');
    const widget = page.getByTestId('launcher').locator('[class*="_widget_"]');
    const target = widget.locator(`[class*="_${control}_"]`);

    await beginPress(page, target);
    await expect(widget).toHaveCSS('transform', 'matrix(0.975, 0, 0, 0.975, 0, 0)');
    await expect
      .poll(() => widget.evaluate((node) => getComputedStyle(node, '::after').opacity))
      .toBe('1');
    await page.mouse.up();
    await expect(widget).toHaveCSS('transform', 'none');
  });
}
