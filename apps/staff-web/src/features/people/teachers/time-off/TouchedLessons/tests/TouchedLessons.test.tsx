import { counted } from '@ab/core';
import type { TouchedLessons as Touched } from '@ab/shared';
import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { CAIRO, touched } from '@/features/people/teachers/time-off/testing/leave.fixtures';
import { TouchedLessons } from '@/features/people/teachers/time-off/TouchedLessons';

const W = t.hr.standIn.web.touched;

function show(data: Touched | undefined, act: 'saving' | 'deleting' = 'saving', tz?: string) {
  const read = { data, isError: false, refetch: vi.fn() };
  render(<TouchedLessons read={read} act={act} tz={tz} />);
}

describe('TouchedLessons: what the days touch (docs/81 §5.1)', () => {
  it('says how many are booked, how many are still to come and how many have a stand-in', () => {
    show(touched(2, { later: 4, stand_ins: 1 }));
    expect(screen.getByText(counted(W.booked, 2))).toBeTruthy();
    expect(screen.getByText(counted(W.later, 4))).toBeTruthy();
    expect(screen.getByText(counted(W.standIns, 1))).toBeTruthy();
    expect(screen.getByText(W.saving)).toBeTruthy();
  });

  it('names the lessons, five at most, then how many more', () => {
    show(touched(8));
    expect(screen.getByText('طالب 1')).toBeTruthy();
    expect(screen.getByText('طالب 5')).toBeTruthy();
    expect(screen.queryByText('طالب 6')).toBeNull();
    expect(screen.getByText(counted(W.more, 3))).toBeTruthy();
  });

  it('shows the hours of the teacher, whose days these are, and says so', () => {
    const [lesson] = touched(1).lessons;
    if (!lesson) throw new Error('one lesson');
    // 23:30 in Cairo; half past midnight on the 18th for a reader in Riyadh.
    show(
      touched(1, { lessons: [{ ...lesson, starts_at: '2027-01-17T21:30:00.000Z' }] }),
      'saving',
      CAIRO,
    );
    expect(screen.getByText(/17 .*11:30/)).toBeTruthy();
    expect(screen.queryByText(/18/)).toBeNull();
    expect(screen.getByText(W.zone.replace('{city}', 'القاهرة'))).toBeTruthy();
  });

  it('a teacher whose zone is not known: the hours of the reader, and says so', () => {
    show(touched(1));
    expect(screen.getByText(t.schedule.zoneNote.replace('{city}', 'الرياض'))).toBeTruthy();
  });

  it('leaves out a number that is zero', () => {
    show(touched(0, { later: 2 }));
    expect(screen.queryByText(counted(W.booked, 0))).toBeNull();
    expect(screen.getByText(counted(W.later, 2))).toBeTruthy();
    expect(screen.queryByText(counted(W.standIns, 0))).toBeNull();
  });

  it('one plain line when the days hold no lesson', () => {
    show(touched(0));
    expect(screen.getByRole('region', { name: W.title }).textContent).toBe(W.none);
  });

  it('says it is counting, and a delete says that no lesson changes', () => {
    show(undefined);
    expect(screen.getByText(W.reading)).toBeTruthy();
    show(touched(1), 'deleting');
    expect(screen.getByText(W.deleting)).toBeTruthy();
  });
});
