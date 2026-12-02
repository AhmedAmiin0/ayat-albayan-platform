// Can this browser take web push (R-NOT-01)? Pure over an injected environment, so every branch
// is tested; readPushEnv() reads the real one. iPhone/iPad Safari only offers push to a site
// added to the Home Screen and opened from there (iOS 16.4+), so a plain tab gets the how-to.

export type WebPushSupport = 'unsupported' | 'ios-install' | 'denied' | 'ready';

export interface PushEnv {
  hasServiceWorker: boolean;
  hasPushManager: boolean;
  hasNotification: boolean;
  /** Notification.permission ('default' when there is no Notification API). */
  permission: NotificationPermission;
  isIos: boolean;
  /** Running as an installed app (display-mode standalone / navigator.standalone). */
  isStandalone: boolean;
}

/** iPhone/iPad Safari outside the Home Screen app: push needs the install first. */
const needsInstall = (env: PushEnv): boolean => env.isIos && !env.isStandalone;

const lacksPush = (env: PushEnv): boolean =>
  !env.hasServiceWorker || !env.hasPushManager || !env.hasNotification;

export function webPushSupport(env: PushEnv): WebPushSupport {
  if (needsInstall(env)) return 'ios-install';
  if (lacksPush(env)) return 'unsupported';
  return env.permission === 'denied' ? 'denied' : 'ready';
}

/** iPadOS reports a Mac user agent; touch points tell it apart. */
function isIosDevice(nav: Pick<Navigator, 'userAgent' | 'platform' | 'maxTouchPoints'>): boolean {
  return (
    /iPad|iPhone|iPod/.test(nav.userAgent) ||
    (nav.platform === 'MacIntel' && nav.maxTouchPoints > 1)
  );
}

/** The window parts read here; an older or embedded browser may lack the optional ones. */
interface PushWindow {
  navigator: Omit<Navigator, 'serviceWorker'> & {
    standalone?: boolean;
    serviceWorker?: ServiceWorkerContainer;
  };
  PushManager?: unknown;
  matchMedia?: Window['matchMedia'];
  Notification?: Pick<typeof Notification, 'permission'>;
}

function isStandalone(win: PushWindow): boolean {
  const legacy = win.navigator.standalone === true;
  return legacy || (win.matchMedia?.('(display-mode: standalone)').matches ?? false);
}

/** Does this browser expose service workers (absent outside a secure context)? */
export const hasServiceWorker = (win: PushWindow = window): boolean =>
  win.navigator.serviceWorker !== undefined;

/** The environment of this window. */
export function readPushEnv(win: PushWindow = window): PushEnv {
  const notification = win.Notification;
  return {
    hasServiceWorker: hasServiceWorker(win),
    hasPushManager: win.PushManager !== undefined,
    hasNotification: notification !== undefined,
    permission: notification?.permission ?? 'default',
    isIos: isIosDevice(win.navigator),
    isStandalone: isStandalone(win),
  };
}
