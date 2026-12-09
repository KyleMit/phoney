// Renders public/favicon.svg to the PNG icons the manifest and iOS need.
// Uses Playwright's Chromium (already a dev dependency) so no image tooling is required.
// Usage: npm run pwa-icons
import { chromium } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const pub = (f) => fileURLToPath(new URL(`../public/${f}`, import.meta.url));
const svg = await readFile(pub('favicon.svg'), 'utf8');

// Maskable icons must keep content inside the central 80% circle, so shrink the phone glyph.
const maskable = svg.replace(
  '<g id="phone">',
  '<g id="phone" transform="translate(256 256) scale(.8) translate(-256 -256)">',
);

const targets = [
  { file: 'pwa-192.png', size: 192, src: svg },
  { file: 'pwa-512.png', size: 512, src: svg },
  { file: 'pwa-maskable-512.png', size: 512, src: maskable },
  { file: 'apple-touch-icon.png', size: 180, src: svg },
];

const browser = await chromium.launch();
const page = await browser.newPage();
for (const t of targets) {
  await page.setViewportSize({ width: t.size, height: t.size });
  await page.setContent(
    `<style>html,body{margin:0}svg{display:block;width:${t.size}px;height:${t.size}px}</style>${t.src}`,
  );
  await page.screenshot({ path: pub(t.file), omitBackground: false });
  console.log('wrote', t.file);
}
await browser.close();
