import { act, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit/lib/i18n/i18n';
import { EndedOffer } from '@ab/web-kit/classroom/closing/RoomClosing/EndedOffer';
import type { EndedOfferProps } from '@ab/web-kit/classroom/closing/RoomClosing/EndedOffer/EndedOffer.types';

const socket = vi.hoisted(() => ({ row: null as ((payload?: unknown) => void) | null }));
vi.mock('@ab/web-kit/lib/http/supabase', () => {
  const ch = {
    on: (_t: string, _f: unknown, cb: (payload?: unknown) => void) => {
      socket.row = cb;
      return ch;
    },
    subscribe: () => ch,
  };
  return { supabase: { channel: () => ch, removeChannel: async () => 'ok' } };
});

const LESSON = 'a1111111-1111-4111-8111-111111111111';
const R = t.roomReopen;
const ENDS = '2026-10-05T17:00:00.000Z';
const show = (over: Partial<EndedOfferProps> = {}) => {
  const props: EndedOfferProps = {
    ended: { reopenUntil: ENDS, lessonId: LESSON, reopen: null },
    onRejoin: vi.fn(),
    onBack: vi.fn(),
    joining: false,
    ...over,
  };
  render(<EndedOffer {...props} />);
  return props;
};
const button = (name: string) => screen.queryByRole<HTMLButtonElement>('button', { name });

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
  vi.setSystemTime(new Date('2026-10-05T16:10:00.000Z'));
});
afterEach(() => vi.useRealTimers());

describe('EndedOffer: the web room ended for everyone', () => {
  it('the teacher or an admin reopens while the lesson time runs, then joins again', async () => {
    const reopen = vi.fn(async () => ({}));
    const props = show({ ended: { reopenUntil: ENDS, lessonId: LESSON, reopen } });
    expect(screen.getByText(R.teacherBody)).toBeTruthy();
    await act(async () => {
      fireEvent.click(button(R.reopen) ?? document.body);
    });
    expect(reopen).toHaveBeenCalledOnce();
    expect(props.onRejoin).toHaveBeenCalledOnce();
  });

  it('the page’s own join under way disables the retry with the joining words', () => {
    show({ joining: true });
    expect(button(t.portal.joining)?.disabled).toBe(true);
  });

  it('a refused reopen says why', async () => {
    const reopen = vi.fn(async () => Promise.reject(new Error('down')));
    show({ ended: { reopenUntil: ENDS, lessonId: LESSON, reopen } });
    await act(async () => {
      fireEvent.click(button(R.reopen) ?? document.body);
    });
    expect(screen.getByText(R.failed)).toBeTruthy();
  });

  it('the family reads that the teacher may reopen it, and may try again', () => {
    const props = show();
    expect(screen.getByText(R.familyBody)).toBeTruthy();
    expect(button(R.reopen)).toBeNull();
    fireEvent.click(button(R.retry) ?? document.body);
    expect(props.onRejoin).toHaveBeenCalledOnce();
  });

  it('a reopened card over Realtime offers the way back in at once', () => {
    show();
    const card = { type: 'lesson_reopened', lesson_id: LESSON, reopen_id: LESSON };
    act(() => socket.row?.({ eventType: 'INSERT', new: { kind: 'card', card } }));
    expect(screen.getByText(R.reopened)).toBeTruthy();
    expect(button(R.rejoin)).toBeTruthy();
  });

  it('after the lesson time, today’s ended screen: only back', () => {
    show({ ended: { reopenUntil: null, lessonId: LESSON, reopen: vi.fn() } });
    expect(button(R.reopen)).toBeNull();
    expect(button(R.retry)).toBeNull();
    expect(screen.getByText(t.roomFlow.ended.body)).toBeTruthy();
    expect(button(t.mobileRoom.back)).toBeTruthy();
  });

  it('the offer goes when the lesson time ends, by a UI timer', () => {
    show({ ended: { reopenUntil: ENDS, lessonId: LESSON, reopen: vi.fn() } });
    expect(button(R.reopen)).toBeTruthy();
    act(() => {
      vi.advanceTimersByTime(50 * 60_000);
    });
    expect(button(R.reopen)).toBeNull();
  });

  it('while the reopen runs, its button says so and waits', async () => {
    const reopen = vi.fn(() => new Promise<never>(() => undefined));
    show({ ended: { reopenUntil: ENDS, lessonId: LESSON, reopen } });
    await act(async () => {
      fireEvent.click(button(R.reopen) ?? document.body);
    });
    expect(button(R.reopening)?.disabled).toBe(true);
  });

  it('the title stays a heading; the changing line is the one announced', () => {
    show();
    expect(screen.getByRole('heading', { name: t.classroom.closedHint })).toBeTruthy();
    expect(screen.getByRole('status').textContent).toBe(R.familyBody);
  });
});
