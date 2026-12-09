import { registerSW } from 'virtual:pwa-register';

/** Chrome on Android can reserve space for the hidden status bar of an installed app. */
export function recoverInstalledFullscreen(): void {
  if (
    !navigator.userAgent.includes('Android') ||
    !window.matchMedia('(display-mode: fullscreen)').matches ||
    !document.fullscreenEnabled
  ) {
    return;
  }

  let attempted = false;
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) attempted = false;
  });
  document.addEventListener(
    'click',
    (event) => {
      // Manifest fullscreen and document fullscreen are separate. A real tap
      // lets Chrome expand the document if its viewport is still too short.
      if (
        attempted ||
        !event.isTrusted ||
        document.fullscreenElement ||
        window.innerHeight >= screen.height - 1
      ) {
        return;
      }
      attempted = true;
      void document.documentElement.requestFullscreen({ navigationUI: 'hide' }).catch(() => {});
    },
    { capture: true },
  );
}

/**
 * Registers the Workbox service worker that precaches the whole app.
 *
 * Update policy: a new version downloads in the background (when online) and
 * waits. It is applied the next time the page is hidden, so the reload never
 * happens in front of the child. Persisted state survives the reload.
 */
export function registerServiceWorker(): void {
  if (import.meta.env.DEV || !('serviceWorker' in navigator)) return;
  let updateReady = false;
  let registration: ServiceWorkerRegistration | undefined;
  const updateSW = registerSW({
    immediate: true,
    onNeedRefresh() {
      updateReady = true;
    },
    onRegisteredSW(_url, reg) {
      registration = reg;
    },
    onRegisterError(err) {
      console.warn('[phoney] service worker registration failed', err);
    },
  });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden' && updateReady) {
      void updateSW(true);
    } else if (document.visibilityState === 'visible' && navigator.onLine) {
      registration?.update().catch(() => {});
    }
  });
}
