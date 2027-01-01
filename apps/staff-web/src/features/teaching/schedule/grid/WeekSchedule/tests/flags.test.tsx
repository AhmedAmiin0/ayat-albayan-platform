import type { LessonView } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { answered, lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { overview } from '@/features/teaching/schedule/overview-fixture';
import { WeekSchedule } from '@/features/teaching/schedule/grid/WeekSchedule/WeekSchedule';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({ to, children }: { to: string; children: ReactNode }) => <a href={to}>{children}</a>,
}));

const CLASH = {
  kind: 'teacher_busy' as const,
  startsAt: '2026-10-04T14:00:00.000Z',
  endsAt: '2026-10-04T14:45:00.000Z',
};
const FLAGGED = lesson({ id: 'a', conflicts: [CLASH] });
// Next week's lesson with a teacher's proposal: not in the week on screen.
const PROPOSED = lesson({
  id: 'p',
  starts_at: '2026-10-11T14:00:00.000Z',
  pending_proposal: {
    id: 'pp',
    proposed_starts_at: '2026-10-12T15:00:00.000Z',
    note: null,
    created_at: '2026-10-02T09:00:00.000Z',
  },
});

function renderWeek(week: LessonView[]) {
  mockApi.onRead(({ path }) =>
    Promise.resolve(
      path.startsWith('/lessons/overview')
        ? overview(week)
        : path.startsWith('/lesson-proposals')
          ? [answered(PROPOSED)]
          : [],
    ),
  );
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <WeekSchedule search={{}} onSearch={vi.fn()} />
    </QueryClientProvider>,
  );
}

describe('WeekSchedule — proposals and flags (R-SCH-08, R-SCH-04)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
  });

  it('the pending requests start folded under their count, so the week grid keeps its room', async () => {
    renderWeek([FLAGGED]);
    const panel = await screen.findByRole('region', { name: new RegExp(t.lessons.proposal.title) });
    const fold = panel.querySelector('details');
    expect(fold?.open).toBe(false);
    const summary = fold?.querySelector('summary');
    expect(summary?.textContent).toContain(t.lessons.proposal.title);
    expect(summary?.textContent).toContain('1');
    if (summary) fireEvent.click(summary);
    expect(fold?.open).toBe(true);
  });

  it('lists pending proposals from any week; opening one shows approve / reject', async () => {
    renderWeek([FLAGGED]);
    const panel = await screen.findByRole('region', { name: new RegExp(t.lessons.proposal.title) });
    const summary = panel.querySelector('summary');
    if (summary) fireEvent.click(summary);
    fireEvent.click(within(panel).getByRole('button', { name: /سهيلة · أبرار/ }));
    const drawer = await screen.findByRole('dialog');
    expect(within(drawer).getByRole('button', { name: t.lessons.proposal.approve })).toBeTruthy();
  });

  it('a generated lesson with a clash is flagged on its chip', async () => {
    renderWeek([FLAGGED]);
    const grid = await screen.findByRole('table', { name: t.schedule.grid });
    const chip = within(grid).getByRole('button', { name: /سهيلة/ });
    expect(within(chip).getByText(t.schedule.needsReview)).toBeTruthy();
  });

  it('a week with no lessons still lists the teachers, never «0 حلقة»', async () => {
    renderWeek([]);
    const grid = await screen.findByRole('table', { name: t.schedule.grid });
    expect(within(grid).getAllByRole('rowheader')).toHaveLength(3);
    expect(within(grid).queryAllByRole('button')).toHaveLength(0);
    expect(screen.queryByText(/^0 /)).toBeNull();
  });

  it('an academy with no teachers yet says so', async () => {
    mockApi.onRead(({ path }) =>
      Promise.resolve(path.startsWith('/lessons/overview') ? overview([], []) : []),
    );
    render(
      <QueryClientProvider client={new QueryClient()}>
        <WeekSchedule search={{}} onSearch={vi.fn()} />
      </QueryClientProvider>,
    );
    expect(await screen.findByRole('heading', { name: t.teachers.empty })).toBeTruthy();
  });
});
