import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t, publicConfigQuery } from '@ab/web-kit';
import { TeacherDialog } from '@/features/people/teachers/form/TeacherDialog/TeacherDialog';
import type { Teacher } from '@ab/shared';
import { teacherFixture } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const T = t.teachers;
const SARA: Teacher = teacherFixture({
  id: 't1',
  display_name_ar: 'أ. سارة',
  display_name_en: null,
  gender: 'female',
  programs: ['quran'],
  phone_e164: null,
  meeting_link: 'https://meet.google.com/xqa-ngdu-fpe',
  meeting_mode: 'platform',
  platform_classroom: true,
  rate_30: null,
  rate_45: null,
  rate_60: null,
  rate_90: null,
  max_students: null,
  status: 'active',
  tz: 'Africa/Cairo',
});

function open(teacher: Teacher | null) {
  mockApi.onRead(() => []);
  mockApi.onWrite(() => ({}));
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, staleTime: Infinity } },
  });
  client.setQueryData(publicConfigQuery.queryKey, {
    ...PUBLIC_SETTING_DEFAULTS,
    custom: {},
    meeting_link_auto: false,
  });
  render(
    <QueryClientProvider client={client}>
      <TeacherDialog teacher={teacher} onClose={vi.fn()} />
    </QueryClientProvider>,
  );
}

const save = () => fireEvent.click(screen.getByRole('button', { name: t.common.save }));
const sent = () =>
  mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[2] as
    | Record<string, unknown>
    | undefined;

describe('teacher dialog sends meeting_mode (owner 2026-10-19)', () => {
  afterEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('a new teacher left on the academy default sends null', async () => {
    open(null);
    fireEvent.change(screen.getByLabelText(T.displayNameAr), { target: { value: 'أ. منى' } });
    save();
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/teachers',
        body: expect.anything(),
      }),
    );
    expect(sent()).toHaveProperty('meeting_mode', null);
  });

  it('editing keeps the teacher mode, and a new choice is sent (the fixed-link note does not block)', async () => {
    open(SARA);
    expect(screen.getByRole('radio', { name: T.meetingModeOption.platform })).toHaveProperty(
      'checked',
      true,
    );
    fireEvent.change(screen.getByLabelText(T.meetingLink), { target: { value: '' } });
    fireEvent.click(screen.getByRole('radio', { name: T.meetingModeOption.static }));
    // The note waits until the templates and integrations lists answered (no flash on a ready academy).
    expect(await screen.findByText(T.meetingModeNoLink)).toBeTruthy();
    save();
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'PATCH',
        path: '/teachers/t1',
        body: expect.anything(),
      }),
    );
    expect(sent()).toMatchObject({ meeting_mode: 'static', meeting_link: null });
  });

  it('back to the academy option sends null', async () => {
    open(SARA);
    fireEvent.click(
      screen.getByRole('radio', {
        name: `${T.meetingModeOption.academy} ${T.meetingModeResolves.static}`,
      }),
    );
    save();
    await waitFor(() => expect(sent()).toHaveProperty('meeting_mode', null));
  });
});
