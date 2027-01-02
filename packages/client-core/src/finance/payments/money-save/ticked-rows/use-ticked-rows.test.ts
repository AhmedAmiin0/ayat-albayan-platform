// @vitest-environment jsdom
import { act, renderHook } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { useTickedRows } from './use-ticked-rows';

const lesson = { owed: 60 };

function ticksAt(paid: number | undefined) {
  const view = renderHook((at) => useTickedRows<typeof lesson>(at), {
    initialProps: { paid, held: false },
  });
  const tick = () =>
    act(() => view.result.current.setTicked((rows) => new Map(rows).set('e1', lesson)));
  const show = (now: number | undefined, held = false) => view.rerender({ paid: now, held });
  const ticked = () => [...view.result.current.ticked.keys()];
  return { tick, show, ticked };
}

describe('useTickedRows: what was ticked for a payment', () => {
  it('keeps the ticks while the paid sum stands, and drops them once it has moved', () => {
    const { tick, show, ticked } = ticksAt(100);
    tick();
    show(100);
    expect(ticked()).toEqual(['e1']);
    show(130);
    expect(ticked()).toEqual([]);
    tick();
    expect(ticked()).toEqual(['e1']);
  });

  it('keeps them for the open form, which may send the same payment again', () => {
    const { tick, show, ticked } = ticksAt(100);
    tick();
    show(130, true);
    expect(ticked()).toEqual(['e1']);
    show(130);
    expect(ticked()).toEqual([]);
  });

  it('does not drop what was ticked before the sum was read', () => {
    const { tick, show, ticked } = ticksAt(undefined);
    tick();
    show(100);
    expect(ticked()).toEqual(['e1']);
    show(130);
    expect(ticked()).toEqual([]);
  });
});
