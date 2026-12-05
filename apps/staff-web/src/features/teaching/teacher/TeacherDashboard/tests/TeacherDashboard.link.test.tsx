import { screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { ME, MONDAY, openHero, TODAY } from './teacher-dashboard-data.fixture';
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

  it('a login without a teachers row is told to call the admin', async () => {
    renderDash(new ApiError(404, { code: 'teacher_not_linked', message: 'teacher_not_linked' }));
    expect(await screen.findByText(t.teacherDash.notLinked)).toBeTruthy();
  });

  it('no hero and no fixed link: the banner says so', async () => {
    renderDash({ ...ME, meeting_link: null }, false, [MONDAY]);
    expect(await screen.findByText(t.teacherDash.noLink)).toBeTruthy();
  });

  it('me.platform_classroom: no banner; the drawer offers the classroom only', async () => {
    const inClassroom = [TODAY, MONDAY].map((l) => ({ ...l, platform_classroom: true }));
    renderDash({ ...ME, platform_classroom: true }, false, inClassroom);
    const { drawer } = await openHero();
    expect(screen.queryByRole('region', { name: t.teacherDash.joinLink })).toBeNull();
    expect(drawer.queryByRole('link', { name: t.teacherDash.join })).toBeNull();
    expect(drawer.queryByRole('link', { name: t.teacherDash.joinLink })).toBeNull();
    expect(drawer.getByRole('button', { name: t.classroom.openNow })).toBeTruthy();
    expect(drawer.queryByRole('button', { name: t.classroom.enter })).toBeNull();
  });

  it('academy switch ON but the teacher is static: with no hero, the banner stays', async () => {
    renderDash(ME, true, [{ ...MONDAY, platform_classroom: false }]);
    await waitFor(() =>
      expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/settings/public' }),
    );
    expect(await screen.findByRole('region', { name: t.teacherDash.joinLink })).toBeTruthy();
  });
});
