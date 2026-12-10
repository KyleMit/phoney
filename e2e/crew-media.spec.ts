/// <reference lib="dom" />
import { expect, test, type Page } from '@playwright/test';
import { openApp, pressNav } from './helpers';

async function openArtClub(page: Page) {
  await page.goto('/?lock=0&sounds=0');
  await openApp(page, 'Crew');
  const crew = page.locator('[data-app-layer="crew"]');
  await crew.getByRole('button', { name: /^art-club\b/ }).tap();
  await expect(crew.getByTestId('crew-composer')).toBeVisible();
  return crew;
}

test('Crew sends pictures offline, keeps the draft, and opens the shared cards from Files', async ({
  page,
  context,
}) => {
  await page.setViewportSize({ width: 360, height: 780 });
  const crew = await openArtClub(page);
  const composer = crew.getByTestId('crew-composer');
  await composer.tap();
  const keyboard = page.getByTestId('keyboard');
  for (const letter of 'hi') await keyboard.locator(`[data-k="${letter}"]`).tap();
  await expect(composer).toHaveText(/^hi$/i);

  // Stay on the already-loaded app. Reloading an offline page exercises the separate PWA test.
  await context.setOffline(true);
  await expect.poll(() => page.evaluate(() => navigator.onLine)).toBe(false);
  const titles = [];
  for (const attachment of [
    { name: /\bPhoto\b/, extension: /\.jpg$/, caption: 'A picture of my toys!' },
    { name: /\bDrawing\b/, extension: /\.png$/, caption: 'I drew this!' },
  ]) {
    await crew.getByRole('button', { name: 'Add to message', exact: true }).tap();
    const sheet = crew.getByRole('dialog', { name: 'Add to message' });
    await sheet.getByRole('button', { name: attachment.name }).tap();
    await expect(crew.getByTestId('crew-sheet')).toHaveCount(0);
    await expect(composer).toHaveText(/^hi$/i);
    const sent = crew.getByTestId('crew-msg').filter({ hasText: attachment.caption });
    const title = sent.getByText(attachment.extension);
    await expect(title).toBeVisible();
    titles.push(await title.innerText());
  }

  await pressNav(page, 'Back');
  await crew
    .getByRole('navigation', { name: 'Crew tabs' })
    .getByRole('button', { name: 'You', exact: true })
    .tap();
  await crew.getByRole('button', { name: /^Files\b/ }).tap();
  const files = crew.getByTestId('crew-files');
  await expect(files.getByRole('heading', { name: 'Files', exact: true })).toBeVisible();
  const fileTile = (title: string) => files.getByRole('button', { name: title, exact: true });
  for (const title of titles) await expect(fileTile(title)).toBeVisible();

  const drawing = titles[1]!;
  await fileTile(drawing).tap();
  const viewer = crew.getByTestId('crew-picture-viewer');
  const drawingDialog = viewer.getByRole('dialog', { name: drawing, exact: true });
  await expect(drawingDialog).toBeVisible();
  await expect(drawingDialog.getByText('You · #art-club', { exact: true })).toBeVisible();
  await pressNav(page, 'Back');
  await expect(viewer).toHaveCount(0);
  await expect(fileTile(drawing)).toBeVisible();
});

test('Crew Back dismisses the reaction picker, then the seeded picture viewer', async ({
  page,
}) => {
  const crew = await openArtClub(page);
  const rainbow = crew.getByRole('button', { name: /rainbow\.png/ });
  await rainbow.tap();
  const viewer = crew.getByTestId('crew-picture-viewer');
  const rainbowDialog = viewer.getByRole('dialog', { name: 'rainbow.png', exact: true });
  await expect(rainbowDialog.getByText('Bunny · #art-club', { exact: true })).toBeVisible();
  await rainbowDialog.getByRole('button', { name: 'Add reaction', exact: true }).tap();
  await expect(crew.getByRole('dialog', { name: 'React to message' })).toBeVisible();
  await expect(viewer).toBeVisible();

  await pressNav(page, 'Back');
  await expect(crew.getByTestId('crew-sheet')).toHaveCount(0);
  await expect(rainbowDialog).toBeVisible();
  await pressNav(page, 'Back');
  await expect(viewer).toHaveCount(0);
  await expect(rainbow).toBeVisible();
  await expect(crew.getByTestId('crew-composer')).toBeVisible();
});
