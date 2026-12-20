import { afterEach, describe, expect, it } from 'vitest';
import { fakeLocks, flush, mount, setVisibility, traced } from './screen-awake.fixture';

const events = traced();

afterEach(() => setVisibility('visible'));

describe('useScreenAwake when the page is hidden and shown again', () => {
  it('asks again once the page is visible: the browser dropped the lock when it hid', async () => {
    const { request, locks } = fakeLocks();
    mount(request, 'connected');
    await flush();
    setVisibility('hidden');
    expect(locks[0]?.release).toHaveBeenCalledOnce();
    setVisibility('visible');
    await flush();
    expect(request).toHaveBeenCalledTimes(2);
  });

  it('traces page_hidden while the room holds', async () => {
    const { request } = fakeLocks();
    mount(request, 'reconnecting');
    await flush();
    setVisibility('hidden');
    await flush();
    expect(events()).toEqual(['page_hidden']);
  });

  it('neither traces nor asks while the room does not hold', async () => {
    const { request } = fakeLocks();
    const view = mount(request, 'connected');
    await flush();
    view.rerender('ended');
    setVisibility('hidden');
    setVisibility('visible');
    await flush();
    expect(events()).toEqual([]);
    expect(request).toHaveBeenCalledOnce();
  });
});
