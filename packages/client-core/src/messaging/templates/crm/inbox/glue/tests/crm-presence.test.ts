import { describe, expect, it, vi } from 'vitest';
import { startCrmPresence } from '../crm-presence';

function deps(seen: boolean) {
  let shownCb: () => void = () => undefined;
  const d = {
    id: 'c1',
    writes: {
      read: { mutationFn: vi.fn(async () => undefined), staleKeys: () => [['crm', 'inbox']] },
      viewing: { mutationFn: vi.fn(async () => undefined), staleKeys: () => [] },
    },
    invalidate: vi.fn(async () => undefined),
    seen: vi.fn(() => seen),
    onShown: (cb: () => void) => {
      shownCb = cb;
      return vi.fn();
    },
  };
  return { d, show: () => shownCb() };
}
const flush = () => new Promise((r) => setTimeout(r, 0));

describe('startCrmPresence', () => {
  it('says «viewing» once and marks read now when seen, then its keys go stale', async () => {
    const { d } = deps(true);
    startCrmPresence(d);
    await flush();
    expect(d.writes.viewing.mutationFn).toHaveBeenCalledWith({ id: 'c1' });
    expect(d.writes.read.mutationFn).toHaveBeenCalledTimes(1);
    expect(d.invalidate).toHaveBeenCalledWith([['crm', 'inbox']]);
  });

  it('unseen: no read mark until it is shown; a failed mark is left', async () => {
    const { d, show } = deps(false);
    d.writes.read.mutationFn.mockRejectedValue(new Error('down'));
    const stop = startCrmPresence(d);
    expect(d.writes.read.mutationFn).not.toHaveBeenCalled();
    d.seen.mockReturnValue(true);
    show();
    await flush();
    expect(d.writes.read.mutationFn).toHaveBeenCalledTimes(1);
    expect(d.invalidate).not.toHaveBeenCalled();
    expect(typeof stop).toBe('function');
  });
});
