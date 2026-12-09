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

## Deviations from the prototypes

- **Icons are inline SVG, not the Material Symbols web font.** Same glyphs and
  sizing, but no font download, no flash of ligature text before the font
  loads, and only the glyphs in use ship. Three names the npm SVG set lacks
  (`auto_awesome`, `battery_saver`, `expand_more`) are vendored in
  `tooling/symbols-extra/`.
- **TypeScript is pinned to 6.0.x** because typescript-eslint does not yet
  support TypeScript 7.
