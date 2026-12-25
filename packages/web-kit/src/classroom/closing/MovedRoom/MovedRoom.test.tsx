import { render, screen } from '@testing-library/react';
import { StrictMode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { MovedRoom } from '@ab/web-kit/classroom/closing/MovedRoom';
import { MOVE_GAP_MS } from '@ab/web-kit/classroom/closing/use-follow-move';
import { t } from '@ab/web-kit/lib/i18n/i18n';

const room = (follow: (() => void) | undefined, refused = false) => (
  <StrictMode>
    <MovedRoom follow={follow} refused={refused}>
      <p>closing</p>
    </MovedRoom>
  </StrictMode>
);
const joins = () => screen.queryByText(t.roomFlow.moving.title) !== null;
const closes = () => screen.queryByText('closing') !== null;

vi.useFakeTimers();

describe('a room that moved', () => {
  // Fake timers stay on: the last move is kept outside React, so time must only go on.
  afterEach(() => void vi.advanceTimersByTime(10 * MOVE_GAP_MS));

  it('is joined again once, in place of the closing screen', () => {
    const follow = vi.fn();
    const { rerender } = render(room(follow));
    rerender(room(follow));
    expect(follow).toHaveBeenCalledOnce();
    expect([joins(), closes()]).toEqual([true, false]);
  });

  it('leaves a second move within a minute to the person, a later one not', () => {
    render(room(vi.fn())).unmount();
    vi.advanceTimersByTime(MOVE_GAP_MS);
    const again = vi.fn();
    const second = render(room(again));
    expect(again).not.toHaveBeenCalled();
    expect(closes()).toBe(true);
    second.unmount();
    vi.advanceTimersByTime(1);
    render(room(again));
    expect(again).toHaveBeenCalledOnce();
  });

  it('gives way to the closing screen when the new join is refused, and joins no more', () => {
    const follow = vi.fn();
    const { rerender } = render(room(follow));
    rerender(room(follow, true));
    expect(closes()).toBe(true);
    rerender(room(follow));
    expect(follow).toHaveBeenCalledOnce();
  });

  it('has nothing to follow on a page with no join of its own', () => {
    render(room(undefined));
    expect(closes()).toBe(true);
  });
});
