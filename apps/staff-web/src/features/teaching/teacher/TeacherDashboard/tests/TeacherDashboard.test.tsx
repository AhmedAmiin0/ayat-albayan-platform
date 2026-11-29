import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { BOARD_CALL, ME, openHero, TODAY } from './teacher-dashboard-data.fixture';
import { mockApi, renderDash } from './teacher-dashboard.fixtures';

vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

describe('TeacherDashboard (R-TCH-03, R-SCH-08)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('today: the hero leads with «سأحضر»; the drawer has her link, the clock, one cancel', async () => {
    renderDash();
    const { hero, drawer } = await openHero();
    expect(within(hero).getByRole('button', { name: t.teacherBoard.confirm }).className).toContain(
      'bg-primary',
    );
    // Cairo = Riyadh on 3 October (summer time): the student's clock reads the same, no extra line.
    expect(drawer.queryByText(/عند الطالب/)).toBeNull();
    // No link of its own, not platform: the classroom, and her profile link as a peer (owner Q3).
    expect(drawer.getByRole('link', { name: t.teacherDash.joinLink }).getAttribute('href')).toBe(
      ME.meeting_link,
    );
    // One query: the board window, 14 days back and ahead of today in her zone (docs/46 D4).
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: BOARD_CALL });
    // Only her own cancel (docs/46 C6), never the admin's, and no family confirm.
    expect(drawer.getAllByRole('button', { name: t.teacherBoard.cancel })).toHaveLength(1);
    expect(drawer.queryByRole('button', { name: t.lessons.event.confirm })).toBeNull();
  });

  it('«سأحضر» on the hero posts her own confirm and says so', async () => {
    mockApi.onWrite(() => TODAY);
    renderDash();
    const hero = await screen.findByRole('region', { name: new RegExp(t.today.next) });
    fireEvent.click(within(hero).getByRole('button', { name: t.teacherBoard.confirm }));
    await waitFor(() =>
      expect(screen.getByRole('status').textContent).toContain(t.teacherBoard.confirmedOk),
    );
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: `/teachers/me/lessons/${TODAY.id}/confirm-attendance`,
      body: undefined,
    });
  });

  it('today only (owner 2026-11-14): no tabs, no students board, no pending reports, no week', async () => {
    renderDash();
    await screen.findByRole('region', { name: new RegExp(t.today.next) });
    expect(screen.queryByRole('tablist')).toBeNull();
    expect(screen.queryByRole('table', { name: t.teacherBoard.tab })).toBeNull();
    expect(screen.queryByRole('region', { name: t.reports.pending })).toBeNull();
    expect(mockApi.reads()).not.toContainEqual({
      method: 'GET',
      path: '/teachers/me/pending-reports',
    });
    // Monday's lesson is not on the home.
    expect(screen.queryAllByRole('article')).toHaveLength(0);
  });
});
