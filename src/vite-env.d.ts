/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare module 'virtual:material-symbols' {
  /** name -> [outline path, filled path] (viewBox "0 -960 960 960") */
  const paths: Record<string, readonly [string, string]>;
  export default paths;
}
