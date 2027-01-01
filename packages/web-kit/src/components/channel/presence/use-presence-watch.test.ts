import { act, renderHook } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import { realtime } from '@ab/testing/presence-realtime';
import { usePresenceWatch } from './use-presence-watch';

vi.mock('@ab/web-kit/lib/http/supabase', async () => {
  const fake = await import('@ab/testing/presence-realtime');
  return fake.realtime.module();
});

beforeEach(() => realtime.reset());

const settled = () => act(async () => undefined);

it('leaves the own topic as soon as the viewer is known', async () => {
  const people = ['me', 'peer'];
  const hook = renderHook(({ selfId }) => usePresenceWatch(people, selfId), {
    initialProps: { selfId: '' },
  });
  await settled();
  expect(realtime.isOpen('me')).toBe(true);
  hook.rerender({ selfId: 'me' });
  await settled();
  act(() => realtime.joinAll());
  expect(realtime.isOpen('me')).toBe(false);
  expect(realtime.isOpen('peer')).toBe(true);
  expect(hook.result.current).toEqual({ live: true, online: new Set(['me']) });
});
