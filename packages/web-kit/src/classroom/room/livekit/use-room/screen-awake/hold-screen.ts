import type { HoldInput, ScreenLock } from './screen-awake.types';

// As for the audio unlock: a touch's pointerup carries the user activation, its pointerdown not.
const GESTURES = ['pointerup', 'keydown'] as const;

const quietly = (lock: ScreenLock): void => void lock.release().catch(() => undefined);
const visible = (): boolean => document.visibilityState === 'visible';

/**
 * Keeps one screen lock while it runs; returns the stop. The browser drops the lock whenever the
 * page is hidden, so it is asked again once the page shows. iOS Safari grants the first lock only
 * inside a user gesture, so a refusal is traced and retried once, on the next tap or key.
 */
export function holdScreen({ request, trace }: HoldInput): () => void {
  let lock: ScreenLock | null = null;
  let asking = false;
  let stopped = false;
  let armed = false;
  const busy = () => stopped || asking || lock !== null;

  const drop = () => {
    const held = lock;
    lock = null;
    if (held) quietly(held);
  };
  const got = (granted: ScreenLock) => {
    asking = false;
    lock = granted;
    if (stopped) drop();
  };
  const take = () => {
    if (busy()) return;
    asking = true;
    request().then(got, refused);
  };
  const retry = () => {
    disarm();
    take();
  };
  const disarm = () => GESTURES.forEach((e) => document.removeEventListener(e, retry, true));
  function refused() {
    asking = false;
    if (armed || stopped) return;
    armed = true;
    trace('wake_lock_refused');
    GESTURES.forEach((e) => document.addEventListener(e, retry, true));
  }
  const hide = () => {
    trace('page_hidden');
    drop();
  };
  const seen = () => (visible() ? take : hide)();

  document.addEventListener('visibilitychange', seen);
  take();
  return () => {
    stopped = true;
    disarm();
    document.removeEventListener('visibilitychange', seen);
    drop();
  };
}
