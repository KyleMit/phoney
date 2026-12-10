import { expect, test } from '@playwright/test';
import { openApp, pressNav } from './helpers';

test('a recent app and its label track the drag, spring back, and dismiss on a long pull', async ({
  page,
}) => {
  await page.goto('/?lock=0&sounds=0');
  await openApp(page, 'Calculator');
  await pressNav(page, 'Recents');

  const recents = page.getByTestId('recents');
  const card = page.locator('[data-app-layer="calculator"]');
  const label = recents.getByText('Calculator', { exact: true });
  await expect(card).toHaveCSS('transform', /^matrix\(0\.64, /);
  const restingCard = await card.boundingBox();
  const restingLabel = await label.boundingBox();
  if (!restingCard || !restingLabel) throw new Error('Recents card has no bounds');

  const x = restingCard.x + restingCard.width / 2;
  const y = restingCard.y + restingCard.height / 2;
  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 28, { steps: 4 });
  await expect(card).toHaveCSS('transition-duration', '0s');
  await expect
    .poll(async () => (await card.boundingBox())?.y ?? 0)
    .toBeCloseTo(restingCard.y - 28, 0);
  await expect
    .poll(async () => (await label.boundingBox())?.y ?? 0)
    .toBeCloseTo(restingLabel.y - 28, 0);

  // A stationary finger before release leaves the short pull below both dismissal thresholds.
  await page.waitForTimeout(120);
  await page.mouse.up();
  await expect.poll(async () => (await card.boundingBox())?.y ?? 0).toBeCloseTo(restingCard.y, 0);

  await page.mouse.move(x, y);
  await page.mouse.down();
  await page.mouse.move(x, y - 100, { steps: 4 });
  await page.mouse.up();
  await expect(recents).toBeHidden();
  await expect(page.getByTestId('launcher')).toHaveAttribute('aria-hidden', 'false');
});
