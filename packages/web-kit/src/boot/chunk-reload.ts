import { WEB_CLIENT_TAG } from '@ab/web-kit/lib/http/client-tag';

const KEY = 'ab.chunk-reload';

type TabStorage = Pick<Storage, 'getItem' | 'setItem'>;

interface ChunkReloadOptions {
  target?: Pick<EventTarget, 'addEventListener'>;
  storage?: TabStorage;
  reload?: () => void;
  /** The page's build (`<app>/<sha>`): one reload per build. */
  build?: string;
}

/** True only the first time this build fails a chunk in this tab; false when storage fails. */
function firstFailure(build: string, storage: () => TabStorage): boolean {
  try {
    if (storage().getItem(KEY) === build) return false;
    storage().setItem(KEY, build);
    return true;
  } catch {
    return false;
  }
}

/**
 * startApp: a lazy chunk that fails to load is most often one a deploy replaced while the page was
 * open, so the page reloads once to get the new index.html. The guard is the build: a second
 * failure on the same build is a real fault and the route's error card shows, so it never loops.
 * The error is not prevented: TanStack Router's lazy routes keep their own one-time reload.
 */
export function reloadOnceOnChunkError(opts: ChunkReloadOptions = {}): void {
  const build = opts.build ?? WEB_CLIENT_TAG;
  // Read on failure, not at boot: a blocked sessionStorage throws on access and must not stop
  // the app from starting.
  const storage = (): TabStorage => opts.storage ?? window.sessionStorage;
  const reload = opts.reload ?? ((): void => window.location.reload());
  (opts.target ?? window).addEventListener('vite:preloadError', () => {
    if (firstFailure(build, storage)) reload();
  });
}
