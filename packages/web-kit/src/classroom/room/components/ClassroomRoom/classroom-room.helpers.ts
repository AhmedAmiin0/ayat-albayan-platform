/** Offline, a reload would swap the app for the browser's error page. */
export const reloadOr = (rejoin?: () => void) => () =>
  navigator.onLine ? window.location.reload() : rejoin?.();
