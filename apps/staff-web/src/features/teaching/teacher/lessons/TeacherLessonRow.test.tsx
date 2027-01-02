import type { LessonView } from '@ab/schedule';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { lesson, SUHAILA } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { t, publicConfigQuery } from '@ab/web-kit';
import { TeacherLessonRow } from './TeacherLessonRow';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

// 4 Oct 14:00Z, 45 min, on her own Meet link (not platform): the lead is a link when it joins.
const L = lesson({ id: 'l-7', starts_at: '2026-10-04T14:00:00.000Z', platform_classroom: false });
const FILLED = 'bg-primary';

function row(at: string, over: LessonView = L, onOpen = vi.fn()) {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date(at));
  const client = new QueryClient();
  client.setQueryData(publicConfigQuery.queryKey, { ...PUBLIC_SETTING_DEFAULTS, custom: {} });
  render(
    <QueryClientProvider client={client}>
      <ul>
        <TeacherLessonRow lesson={over} tz="Africa/Cairo" onOpen={onOpen} onDone={vi.fn()} />
      </ul>
    </QueryClientProvider>,
  );
  return within(screen.getByRole('listitem'));
}

// docs/48: exactly one lead per state, secondary on a row except a live join.
describe('TeacherLessonRow', () => {
  afterEach(() => vi.useRealTimers());

  it('before the window: «سأحضر», secondary', () => {
    const li = row('2026-10-04T10:00:00.000Z');
    expect(li.getByRole('button', { name: t.teacherBoard.confirm }).className).not.toContain(
      FILLED,
    );
    expect(li.queryByRole('link')).toBeNull();
  });

  it('in the window before ends_at: «ادخل الحلقة», filled', () => {
    const li = row('2026-10-04T14:10:00.000Z');
    const join = li.getByRole('link', { name: t.teacherDash.join });
    expect(join.className).toContain(FILLED);
    expect(li.queryByRole('link', { name: t.reports.open })).toBeNull();
  });

  it('after ends_at, the window still open: «اكتب التقرير» leads; the join waits in the drawer', () => {
    const li = row('2026-10-04T15:00:00.000Z');
    expect(li.getByRole('link', { name: t.reports.open })).toBeTruthy();
    expect(li.queryByRole('link', { name: t.teacherDash.join })).toBeNull();
  });

  it('a sent report: no lead', () => {
    const report = { id: 'r', status: 'submitted' as const, sent_at: '2026-10-04T14:50:00.000Z' };
    const li = row('2026-10-04T15:00:00.000Z', { ...L, students: [{ ...SUHAILA, report }] });
    expect(li.getAllByRole('button')).toHaveLength(1);
    expect(li.queryByRole('link')).toBeNull();
  });

  it('given to somebody else at its hour: the row says so and never that it moved', () => {
    const given = { ...L, status: 'rescheduled' as const, given_to_stand_in: true };
    const li = row('2026-10-04T10:00:00.000Z', given);
    expect(li.getByText(t.lessons.givenAway.full)).toBeTruthy();
    expect(li.queryByText(t.enums.lessonStatus.rescheduled)).toBeNull();
  });

  it('one of two reports sent: the button stays, names who is left and opens that form', () => {
    const report = { id: 'r', status: 'submitted' as const, sent_at: '2026-10-04T14:50:00.000Z' };
    const students = [
      { ...SUHAILA, id: 's-1', report },
      { ...SUHAILA, id: 's-2', name: 'آية', report: null },
    ];
    const li = row('2026-10-04T15:00:00.000Z', { ...L, status: 'completed', students });
    const write = li.getByRole('link', { name: 'اكتب تقرير آية' });
    expect(write.getAttribute('href')).toBe('/teacher/report/l-7?student=s-2');
  });

  it('the row opens the drawer, labelled by its names', () => {
    const onOpen = vi.fn();
    const li = row('2026-10-04T10:00:00.000Z', L, onOpen);
    const name = t.lessons.sheet.openRow.replace('{names}', SUHAILA.name);
    fireEvent.click(li.getByRole('button', { name }));
    expect(onOpen).toHaveBeenCalledWith('l-7');
  });
});
