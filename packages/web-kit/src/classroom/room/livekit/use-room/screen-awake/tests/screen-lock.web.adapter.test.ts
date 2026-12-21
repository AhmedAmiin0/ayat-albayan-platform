import { afterEach, describe, expect, it, vi } from 'vitest';
import { requestScreenLock } from '@ab/web-kit/classroom/room/livekit/use-room/screen-awake/screen-lock.web.adapter';

const original = Object.getOwnPropertyDescriptor(navigator, 'wakeLock');
const setWakeLock = (value: unknown) =>
  Object.defineProperty(navigator, 'wakeLock', { configurable: true, value });

afterEach(() => {
  Reflect.deleteProperty(navigator, 'wakeLock');
  if (original) Object.defineProperty(navigator, 'wakeLock', original);
});

describe('requestScreenLock on the web', () => {
  it('asks the browser for a screen lock', async () => {
    const sentinel = { release: () => Promise.resolve() };
    const request = vi.fn(() => Promise.resolve(sentinel));
    setWakeLock({ request });
    await expect(requestScreenLock()).resolves.toBe(sentinel);
    expect(request).toHaveBeenCalledWith('screen');
  });

  it('rejects where the browser has no Screen Wake Lock API', async () => {
    setWakeLock(undefined);
    await expect(requestScreenLock()).rejects.toBeInstanceOf(TypeError);
  });

  it('passes a refusal on as a rejection', async () => {
    setWakeLock({ request: () => Promise.reject(new Error('NotAllowedError')) });
    await expect(requestScreenLock()).rejects.toThrow('NotAllowedError');
  });
});
