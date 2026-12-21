import { fireEvent } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { fakeLocks, flush, mount, traced } from './screen-awake.fixture';

const events = traced();

describe('useScreenAwake when the browser refuses the lock', () => {
  it('traces wake_lock_refused once and retries on the next tap', async () => {
    const { request, refuse } = fakeLocks();
    refuse();
    mount(request, 'connected');
    await flush();
    expect(events()).toEqual(['wake_lock_refused']);
    fireEvent.pointerDown(document.body);
    expect(request).toHaveBeenCalledOnce();
    fireEvent.pointerUp(document.body);
    await flush();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('retries once on a key press, and a second tap asks no more', async () => {
    const { request, refuse } = fakeLocks();
    refuse();
    refuse();
    mount(request, 'connected');
    await flush();
    fireEvent.keyDown(document.body, { key: 'a' });
    await flush();
    fireEvent.pointerUp(document.body);
    await flush();
    expect(request).toHaveBeenCalledTimes(2);
    expect(events()).toEqual(['wake_lock_refused']);
  });

  it('does not retry on a tap once the room ended', async () => {
    const { request, refuse } = fakeLocks();
    refuse();
    const view = mount(request, 'connected');
    await flush();
    view.rerender('ended');
    fireEvent.pointerUp(document.body);
    await flush();
    expect(request).toHaveBeenCalledOnce();
  });
});
