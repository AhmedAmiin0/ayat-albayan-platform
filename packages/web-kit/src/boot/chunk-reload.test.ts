import { describe, expect, it, vi } from 'vitest';
import { reloadOnceOnChunkError } from './chunk-reload';

const chunkFailed = (): Event => new Event('vite:preloadError', { cancelable: true });

/** One page load: a fresh window (event target) on the tab's sessionStorage. */
function page(build: string, storage?: Pick<Storage, 'getItem' | 'setItem'>) {
  const target = new EventTarget();
  const reload = vi.fn();
  reloadOnceOnChunkError({ target, reload, build, storage });
  return { reload, fail: () => target.dispatchEvent(chunkFailed()) };
}

describe('reloadOnceOnChunkError (a lazy chunk a deploy removed)', () => {
  it('reloads on the first failed chunk', () => {
    const tab = page('web/abc1234');
    tab.fail();
    expect(tab.reload).toHaveBeenCalledTimes(1);
  });

  it('does not reload again on the same build after that reload', () => {
    page('web/abc1234').fail();
    const after = page('web/abc1234');
    after.fail();
    after.fail();
    expect(after.reload).not.toHaveBeenCalled();
  });

  it('reloads once more when the reload landed on a newer build that fails too', () => {
    page('web/abc1234').fail();
    const newer = page('web/def5678');
    newer.fail();
    newer.fail();
    expect(newer.reload).toHaveBeenCalledTimes(1);
  });

  it('leaves the error to the route (no preventDefault) so its own handling still runs', () => {
    const target = new EventTarget();
    reloadOnceOnChunkError({ target, reload: vi.fn(), build: 'web/abc1234' });
    const event = chunkFailed();
    target.dispatchEvent(event);
    expect(event.defaultPrevented).toBe(false);
  });

  it('never reloads when the tab storage is blocked (no guard, no reload)', () => {
    const blocked = {
      getItem: () => {
        throw new DOMException('blocked', 'SecurityError');
      },
      setItem: () => undefined,
    };
    const tab = page('web/abc1234', blocked);
    expect(() => tab.fail()).not.toThrow();
    expect(tab.reload).not.toHaveBeenCalled();
  });

  it('never reloads when the guard cannot be written', () => {
    const full = {
      getItem: () => null,
      setItem: () => {
        throw new DOMException('full', 'QuotaExceededError');
      },
    };
    const tab = page('web/abc1234', full);
    tab.fail();
    expect(tab.reload).not.toHaveBeenCalled();
  });

  it('listens on the window by default, once for this build', () => {
    const reload = vi.fn();
    reloadOnceOnChunkError({ reload });
    window.dispatchEvent(chunkFailed());
    window.dispatchEvent(chunkFailed());
    expect(reload).toHaveBeenCalledTimes(1);
  });

  it('ignores every other event', () => {
    const target = new EventTarget();
    const reload = vi.fn();
    reloadOnceOnChunkError({ target, reload, build: 'web/abc1234' });
    target.dispatchEvent(new Event('error'));
    expect(reload).not.toHaveBeenCalled();
  });
});
