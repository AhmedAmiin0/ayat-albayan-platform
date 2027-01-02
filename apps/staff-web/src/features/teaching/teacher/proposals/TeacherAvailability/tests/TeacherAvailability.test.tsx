import type { TeacherMe } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { timeOffFixture } from '@ab/shared/testing';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { renderLeave } from '@/test/leave-harness';
import {
  TeacherAvailability,
  teacherAvailabilitySearch,
  type AvailabilityTab,
} from '@/features/teaching/teacher/proposals/TeacherAvailability';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const ME: TeacherMe = {
  id: 't-1',
  display_name_ar: 'معلمة',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: null,
  meeting_mode: null,
  platform_classroom: false,
  students: [],
};
const OFFS = [timeOffFixture({ id: 'o-1' }), timeOffFixture({ id: 'o-2' })];

function show(tab: AvailabilityTab, onTab = vi.fn()) {
  mockApi.onRead(({ path }) => Promise.resolve(path.endsWith('/time-off') ? OFFS : []));
  render(
    <QueryClientProvider client={new QueryClient()}>
      <TeacherAvailability me={ME} tab={tab} onTab={onTab} />
    </QueryClientProvider>,
  );
  return onTab;
}

describe('TeacherAvailability: weekly times and time off in two tabs', () => {
  afterEach(cleanup);

  it('opens on the weekly times and keeps the time off out of the page', async () => {
    show('weekly');
    expect(await screen.findByRole('table', { name: t.availability.title })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: t.availability.timeOff })).toBeNull();
    const panel = screen.getByRole('tabpanel');
    const tab = screen.getByRole('tab', { selected: true });
    expect(panel.getAttribute('aria-labelledby')).toBe(tab.id);
    const save = screen.getByRole('button', { name: t.availability.save });
    expect(save.closest('.sticky')).toBeTruthy();
  });

  it('shows the time off alone in its tab, counted', async () => {
    show('timeOff');
    expect(await screen.findByRole('heading', { name: t.availability.timeOff })).toBeTruthy();
    expect(screen.queryByRole('table', { name: t.availability.title })).toBeNull();
    expect((await screen.findByRole('tab', { name: /2/ })).textContent).toContain(
      t.availability.timeOff,
    );
  });

  it('asks the route to switch tabs', async () => {
    const onTab = show('weekly');
    fireEvent.click(await screen.findByRole('tab', { name: new RegExp(t.availability.timeOff) }));
    expect(onTab).toHaveBeenCalledWith('timeOff');
  });

  it('?tab= falls back to the weekly times for an unknown value', () => {
    expect(teacherAvailabilitySearch.parse({ tab: 'nope' })).toEqual({ tab: undefined });
    expect(teacherAvailabilitySearch.parse({ tab: 'timeOff' })).toEqual({ tab: 'timeOff' });
  });

  it('with the leave part on, a teacher reads the days in their own zone', async () => {
    mockApi.onRead(({ path }) => Promise.resolve(path.endsWith('/time-off') ? OFFS : []));
    renderLeave(<TeacherAvailability me={ME} tab="timeOff" onTab={vi.fn()} />, {
      role: 'teacher',
      keys: ['availability.read', 'availability.write'],
    });
    const hint = t.hr.standIn.web.zoneHint.replace('{city}', 'القاهرة');
    expect(await screen.findByText(hint)).toBeTruthy();
  });
});
