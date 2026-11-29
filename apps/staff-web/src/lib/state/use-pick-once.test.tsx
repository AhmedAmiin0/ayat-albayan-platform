import { renderHook } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { usePickOnce, type PickOnce } from './use-pick-once';

const isTwo = (n: number) => n === 2;
const render = (props: PickOnce<number>) =>
  renderHook((p: PickOnce<number>) => usePickOnce(p), { initialProps: props });

describe('usePickOnce', () => {
  it('waits for the options, then picks the match once', () => {
    const onPick = vi.fn();
    const hook = render({ wanted: true, items: undefined, match: isTwo, onPick });
    expect(onPick).not.toHaveBeenCalled();
    hook.rerender({ wanted: true, items: [1, 2, 3], match: isTwo, onPick });
    hook.rerender({ wanted: true, items: [2], match: isTwo, onPick });
    expect(onPick).toHaveBeenCalledExactlyOnceWith(2);
  });

  it('never picks while not wanted', () => {
    const onPick = vi.fn();
    render({ wanted: false, items: [2], match: isTwo, onPick });
    expect(onPick).not.toHaveBeenCalled();
  });

  it('a miss is final: a later list with the match picks nothing', () => {
    const onPick = vi.fn();
    const hook = render({ wanted: true, items: [1], match: isTwo, onPick });
    hook.rerender({ wanted: true, items: [2], match: isTwo, onPick });
    expect(onPick).not.toHaveBeenCalled();
  });
});
