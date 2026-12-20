import { act } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { fakeClient } from '@ab/web-kit/classroom/room/livekit/fake-client';
import { flush, start } from './join-clients.fixture';

const release = vi.fn(() => Promise.resolve());
const request = vi.fn(() => Promise.resolve({ release }));

const granting = Object.getOwnPropertyDescriptor(navigator, 'wakeLock');

afterEach(() => {
  if (granting) Object.defineProperty(navigator, 'wakeLock', granting);
});

describe('useRoom keeps the screen awake', () => {
  it('holds a screen lock while connected and releases it on leave', async () => {
    Object.defineProperty(navigator, 'wakeLock', { configurable: true, value: { request } });
    const { result } = start(fakeClient());
    await flush();
    expect(request).toHaveBeenCalledWith('screen');
    act(() => result.current.leave());
    expect(release).toHaveBeenCalledOnce();
  });
});
