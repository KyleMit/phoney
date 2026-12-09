# Phoney

A pretend phone for toddlers that works offline. It looks and behaves like a
real Android phone (launcher, status bar, nav buttons, quick settings, recents,
notifications, calls, on-screen keyboard and ten apps), but nothing connects
to the internet and nothing is sent anywhere.

Installable PWA for Android and iOS. On Android, Phoney opens without Chrome's
address bar and keeps system navigation available. Lock it in with **Screen
Pinning** (Android) or **Guided Access** (iOS).

## Develop

```bash
npm install
npx playwright install chromium webkit   # once, for e2e tests
npm run dev                              # http://localhost:5173
```

| Script              | What it does                                                         |
| ------------------- | -------------------------------------------------------------------- |
| `npm run dev`       | Vite dev server (service worker disabled)                            |
| `npm run build`     | Typecheck + production build with precaching service worker          |
| `npm run preview`   | Serve the production build                                           |
| `npm test`          | Unit/component tests (Vitest)                                        |
| `npm run test:e2e`  | Playwright on Pixel 7 (Chromium) + iPhone 15 (WebKit), incl. offline |
| `npm run check`     | typecheck + lint + format check + unit tests                         |
| `npm run pwa-icons` | Re-render PNG app icons from `public/favicon.svg`                    |

## Install on a device

Serve `dist/` over HTTPS (any static host), open it once on the device, then
**Add to Home Screen**. After the first load everything is precached and the
app works in airplane mode.

- **Android:** Chrome menu -> Install app. Then Settings -> Security -> App
  pinning, open Phoney, Overview -> pin.
- **iOS:** Safari Share -> Add to Home Screen. Then Settings -> Accessibility
  -> Guided Access, open Phoney, triple-click the side button.

## How it's built

- **React 19 + TypeScript + Vite**, CSS Modules, no UI library.
- **`src/shell/`** is the phone: launcher, bars, recents, quick settings,
  notifications, calls and the pretend keyboard. It gives every app one
  `PhoneServices` object (`src/shell/phone/types.ts`) for sounds, toasts,
  notifications, calls, the keyboard and Back.
- **`src/apps/<app>/`** holds one folder per app. Apps are lazy-loaded, and up
  to 7 stay mounted in the background like a real phone; hidden apps pause
  their timers and animations.
- **Offline:** the service worker precaches everything (code, fonts, icons).
  Icons are inlined SVG and fonts are self-hosted, so nothing is fetched at
  runtime. Updates install in the background and apply when the app is hidden.
- **Saved state:** small versioned `localStorage` stores (`src/lib/storage.ts`)
  that fall back to defaults if their data is missing or corrupt.
- **Tests:** pure logic and content have unit tests next to them; each app has
  a few component tests; Playwright covers smoke flows and offline use.

## Where things live

See [`docs/DESIGN_IMPORT.md`](docs/DESIGN_IMPORT.md) for the map of the code,
the design tokens, and how the code differs from the design prototypes.
