import { act } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fakeLocks, flush, mount } from './screen-awake.fixture';

describe('useScreenAwake while the room is live', () => {
  it.each(['connected', 'reconnecting'] as const)('asks for a screen lock when %s', async (s) => {
    const { request } = fakeLocks();
    mount(request, s);
    await flush();
    expect(request).toHaveBeenCalledOnce();
  });

  it.each(['connecting', 'ended', 'closed', 'duplicate', 'removed'] as const)(
    'asks for none while %s',
    async (s) => {
      const { request } = fakeLocks();
      mount(request, s);
      await flush();
      expect(request).not.toHaveBeenCalled();
    },
  );

  it('keeps the one lock through a reconnect: no second lock while one is held', async () => {
    const { request, locks } = fakeLocks();
    const view = mount(request, 'connecting');
    view.rerender('connected');
    await flush();
    view.rerender('reconnecting');
    view.rerender('connected');
    await flush();
    expect(request).toHaveBeenCalledOnce();
    expect(locks[0]?.release).not.toHaveBeenCalled();
  });

  it('releases the lock when the room ends', async () => {
    const { request, locks } = fakeLocks();
    const view = mount(request, 'connected');
    await flush();
    view.rerender('ended');
    expect(locks[0]?.release).toHaveBeenCalledOnce();
  });

  it('releases the lock when the person leaves, though the status has not changed yet', async () => {
    const { request, locks } = fakeLocks();
    const view = mount(request, 'connected');
    await flush();
    act(() => view.result.current.release());
    expect(locks[0]?.release).toHaveBeenCalledOnce();
    view.rerender('reconnecting');
    await flush();
    expect(request).toHaveBeenCalledOnce();
  });

  it('releases the lock on unmount', async () => {
    const { request, locks } = fakeLocks();
    const view = mount(request, 'connected');
    await flush();
    view.unmount();
    expect(locks[0]?.release).toHaveBeenCalledOnce();
  });

  it('releases a lock that is granted only after the room ended', async () => {
    const { request, locks } = fakeLocks();
    const view = mount(request, 'connected');
    view.rerender('ended');
    await flush();
    expect(locks[0]?.release).toHaveBeenCalledOnce();
  });
});
