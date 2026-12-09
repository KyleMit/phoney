# Design import guide

The designer's entry point for the next design round. Phoney was ported from
the v1 HTML prototypes (`*.dc.html`). After the port, **this repo is the only
source of truth**; the prototypes are not kept.

_This document is filled in as the port progresses._

## Map: design file -> code

| Design file        | Code                    |
| ------------------ | ----------------------- |
| `Phoney.dc.html`   | `src/shell/`            |
| `Keyboard.dc.html` | `src/shell/keyboard/`   |
| `AppIcon.dc.html`  | `src/shell/AppIcon.tsx` |
| `<App>.dc.html`    | `src/apps/<app>/`       |

## Icons

Material Symbols Rounded, weight 400, rendered by `<Icon name size fill />`
(`src/shell/Icon.tsx`). Prototype span -> code:

```html
<span
  style="font-family:'Material Symbols Rounded'; font-size:28px; font-variation-settings:'FILL' 1"
  >call</span
>
```

```tsx
<Icon name="call" size={28} fill />
```

Each area lists the names it uses in an `icons.ts` file; the build inlines
exactly those glyphs as SVG. Using a name that isn't listed is a type error;
listing one that doesn't exist fails the build.

## How an app is laid out

`src/apps/calculator/` is the reference port; every app follows it.

| File               | Holds                                                                                           |
| ------------------ | ----------------------------------------------------------------------------------------------- |
| `index.tsx`        | The app root: `export default memo(App)`, receiving `AppProps` (`phone`, `sb`, `intent`).       |
| `<App>.module.css` | Styles, with the prototype's literal values. Keyframes keep the prototype's names (`ca-shake`). |
| `engine.ts` etc.   | Logic with no React in it (rules, parsing, data). This is where unit tests go.                  |
| `data/*.ts`        | Content as typed data: contacts, chats, posts, puzzles, tunes. Re-skin here.                    |
| `components/`      | Screens and parts, once `index.tsx` gets big. Keep files reasonably small.                      |
| `*.test.ts(x)`     | Logic tests, plus a few component tests through `renderApp()` from `src/test/renderApp.tsx`.    |
| `icons.ts`         | The Material Symbols names the app uses.                                                        |

Fonts are self-hosted, latin subset only, one file per family in
`src/styles/fonts/`. An app imports the ones it uses
(`import '@/styles/fonts/nunito.css'`) and sets `font-family` from the
tokens (`var(--font-nunito)`), so a font only loads when its app opens.

Mapping prototype idioms to code:

| Prototype                                    | Code                                                                                          |
| -------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `style="..."` with fixed values              | a class in the CSS module                                                                     |
| `style="... {{ value }}"`                    | inline `style={{ ... }}` for that property only                                               |
| `style-active="..."`                         | a `:active` rule                                                                              |
| `<sc-if>` / `<sc-for>`                       | `&&` / `.map()`                                                                               |
| `applyIntent` in `componentDidMount/Update`  | `useIntent(intent, apply)`                                                                    |
| `this.ph.registerBack(id, fn)`               | `useBackHandler(id, fn)`                                                                      |
| `this.ph.*` (sound, toast, vibrate, ...)     | `phone.*` from props, or `usePhone()` in child components                                     |
| `componentDidMount` timers                   | `useInterval` / `useTimeouts` (`src/lib/timers.ts`), paused when hidden via `useAppVisible()` |
| state that should survive a reload           | `createStore` + `usePersistentState` (`src/lib/`)                                             |
| `{ x: 'kb-bounce .8s ...' }` style animation | the same string; global keyframes live in `src/styles/animations.css`                         |

## Deviations from the prototypes

- **Icons are inline SVG, not the Material Symbols web font.** Same glyphs and
  sizing, but no font download, no flash of ligature text before the font
  loads, and only the glyphs in use ship. Three names the npm SVG set lacks
  (`auto_awesome`, `battery_saver`, `expand_more`) are vendored in
  `tooling/symbols-extra/`.
- **TypeScript is pinned to 6.0.x** because typescript-eslint does not yet
  support TypeScript 7.
- **Search picks the longest matching word.** "a big fire truck" shows the
  fire truck; the prototype matched "truck" first.

### Calculator

- **No `eval`.** The prototype rewrote the expression into JavaScript and ran
  it with `Function()`. The port parses it with a small grammar
  (`engine.ts`), which also works under a strict Content Security Policy.
  Results match, and two inputs the prototype rejected now work: `−2^2`
  (= −4) and factorial after a bracket, like `√(9)!`.
- **The shake plays on every rejected key.** The prototype toggled the
  animation on and off, so every second mistake didn't shake.
- **History is saved** (last 30), per the README's "persist light state".
- **Small input fixes:** a lone leading `−` can't become another operator,
  `%` can follow a result, a digit after `²` inserts `×`, and the live
  preview uses the display minus (`−3`, not `-3`).
