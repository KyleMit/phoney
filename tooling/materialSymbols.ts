/**
 * Vite plugin: serves `virtual:material-symbols`, a map of Material Symbols
 * (Rounded, weight 400) SVG path data for exactly the icon names the app uses.
 *
 * Icon names are declared per area in `src/**\/icons.ts` files
 * (`export const icons = ['call', 'sms'] as const`). The plugin reads those
 * lists at build time and inlines the matching outline + filled paths from
 * `tooling/symbols-extra/` (vendored glyphs the npm package lacks) or
 * `@material-symbols/svg-400`, so icons:
 *   - render synchronously (no icon-font flash, nothing to download),
 *   - work offline with zero runtime requests,
 *   - only ship the glyphs we use.
 */
import { globSync, readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import type { Plugin } from 'vite';

const VIRTUAL_ID = 'virtual:material-symbols';
const RESOLVED_ID = '\0' + VIRTUAL_ID;
const NAME_RE = /['"]([a-z0-9_]+)['"]/g;
const PATH_RE = /<path d="([^"]+)"\s*\/>/g;

export function collectIconNames(files: string[]): string[] {
  const names = new Set<string>();
  for (const file of files) {
    const src = readFileSync(file, 'utf8');
    for (const m of src.matchAll(NAME_RE)) names.add(m[1]!);
  }
  return [...names].sort();
}

function readPath(dirs: string[], file: string): string | null {
  for (const dir of dirs) {
    const full = path.join(dir, file);
    if (!existsSync(full)) continue;
    const svg = readFileSync(full, 'utf8');
    const ds = [...svg.matchAll(PATH_RE)].map((m) => m[1]);
    if (ds.length) return ds.join('');
  }
  return null;
}

/** `dirs` are searched in order; each holds `<name>.svg` and optionally `<name>-fill.svg`. */
export function buildIconModule(names: string[], dirs: string[]): string {
  const entries: string[] = [];
  const missing: string[] = [];
  for (const name of names) {
    const outline = readPath(dirs, `${name}.svg`);
    if (!outline) {
      missing.push(name);
      continue;
    }
    const filled = readPath(dirs, `${name}-fill.svg`) ?? outline;
    entries.push(
      `  ${JSON.stringify(name)}: [${JSON.stringify(outline)}, ${JSON.stringify(filled)}],`,
    );
  }
  if (missing.length) {
    throw new Error(
      `[material-symbols] Unknown icon name(s): ${missing.join(', ')}. ` +
        'Check spelling against https://fonts.google.com/icons (Rounded).',
    );
  }
  return `export default {\n${entries.join('\n')}\n};\n`;
}

export function materialSymbols(opts: { root?: string } = {}): Plugin {
  const require = createRequire(import.meta.url);
  const extraDir = fileURLToPath(new URL('./symbols-extra', import.meta.url));
  const symbolsDir = path.join(
    path.dirname(require.resolve('@material-symbols/svg-400/package.json')),
    'rounded',
  );
  let root = opts.root ?? process.cwd();
  return {
    name: 'phoney:material-symbols',
    configResolved(config) {
      root = opts.root ?? config.root;
    },
    resolveId(id) {
      return id === VIRTUAL_ID ? RESOLVED_ID : undefined;
    },
    load(id) {
      if (id !== RESOLVED_ID) return undefined;
      const files = globSync('src/**/icons.ts', { cwd: root }).map((f) => path.join(root, f));
      for (const f of files) this.addWatchFile(f);
      return buildIconModule(collectIconNames(files), [extraDir, symbolsDir]);
    },
    // icons.ts files are only type-imported, so they aren't in the dev module graph:
    // rebuild the virtual module ourselves when one is added, edited or removed.
    configureServer(server) {
      const client = server.environments.client;
      const onChange = (file: string) => {
        if (path.basename(file) !== 'icons.ts') return;
        const mod = client.moduleGraph.getModuleById(RESOLVED_ID);
        if (mod) void client.reloadModule(mod);
      };
      server.watcher.on('add', onChange).on('change', onChange).on('unlink', onChange);
    },
  };
}
