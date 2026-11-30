import type { TeacherMe } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { setTeacherPages } from '@/lib/settings/teacher-pages-testing';
import { TeacherDashboard } from '@/features/teaching/teacher/TeacherDashboard/TeacherDashboard';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));

const TEACHER = '00000000-0000-4000-8000-0000000000a1';
const ME: TeacherMe = {
  id: TEACHER,
  display_name_ar: 'معلمة',
  gender: 'female',
  programs: ['quran'],
  tz: 'Africa/Cairo',
  meeting_link: null,
  meeting_mode: null,
  platform_classroom: true,
  students: [],
};
const INSTANT = t.meetings.internal.item;
const SCHEDULED = t.meetingInvites.scheduledItem;

function renderDash(patch: Record<string, boolean>) {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  setTeacherPages(client, false, patch);
  render(
    <QueryClientProvider client={client}>
      <TeacherDashboard />
    </QueryClientProvider>,
  );
}

const button = (name: string) => screen.queryByRole('button', { name: new RegExp(name) });

describe('TeacherDashboard meetings follow «صفحات المعلم» (owner 2026-11-13)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.onRead(({ path }) => Promise.resolve(path === '/teachers/me' ? ME : []));
  });

  it('both switches off: no meeting button and no meetings list', async () => {
    renderDash({});
    await screen.findByText(t.teacherDash.noLessonsToday);
    expect(button(INSTANT)).toBeNull();
    expect(button(SCHEDULED)).toBeNull();
    expect(screen.queryByRole('region', { name: t.meetings.internal.list })).toBeNull();
    expect(
      mockApi
        .reads()
        .map((r): [string] => [r.path])
        .some((c) => c[0] === '/meetings'),
    ).toBe(false);
  });

  it('only «اجتماع داخلي» on: the instant button and the list, no scheduled button', async () => {
    renderDash({ teacher_internal_meetings_enabled: true });
    await screen.findByText(t.teacherDash.noLessonsToday);
    expect(button(INSTANT)).toBeTruthy();
    expect(button(SCHEDULED)).toBeNull();
    await waitFor(() =>
      expect(
        mockApi
          .reads()
          .map((r): [string] => [r.path])
          .some((c) => c[0] === '/meetings'),
      ).toBe(true),
    );
  });

  it('only «اجتماع مجدول» on: the scheduled button alone', async () => {
    renderDash({ teacher_scheduled_meetings_enabled: true });
    await screen.findByText(t.teacherDash.noLessonsToday);
    expect(button(INSTANT)).toBeNull();
    expect(button(SCHEDULED)).toBeTruthy();
  });
});
