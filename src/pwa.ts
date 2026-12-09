import { registerSW } from 'virtual:pwa-register';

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
