import { ApiError } from '@ab/client-core';
import { PUBLIC_SETTING_DEFAULTS } from '@ab/settings';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t, publicConfigQuery } from '@ab/web-kit';
import { TeacherDialog } from '@/features/people/teachers/form/TeacherDialog/TeacherDialog';
import type { Teacher } from '@ab/shared';
import { teacherFixture } from '@ab/shared/testing';
import { mockCall } from '@ab/testing/mock-call';

// docs/30 §7.

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const U = t.familyAuth.teacherUsername;
const OMAR: Teacher = teacherFixture({
  id: 't1',
  display_name_ar: 'أ. عمر',
  display_name_en: null,
  gender: 'male',
  programs: ['quran'],
  phone_e164: null,
  meeting_link: null,
  meeting_mode: null,
  platform_classroom: false,
  rate_30: null,
  rate_45: null,
  rate_60: null,
  rate_90: null,
  max_students: null,
  status: 'active',
  tz: 'Africa/Cairo',
  profile_id: 'p1',
  username: 'omar',
});

function show(teacher: Teacher | null) {
  mockApi.onRead(() => []);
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

const field = () => screen.getByLabelText<HTMLInputElement>(U.label);
const type = (value: string) => fireEvent.change(field(), { target: { value } });
const save = () => fireEvent.click(screen.getByRole('button', { name: t.common.save }));
const body = () =>
  mockApi.writes().map((r): [string, string, unknown] => [r.method, r.path, r.body])[0]?.[2] as
    | Record<string, unknown>
    | undefined;

describe('teacher dialog: username (docs/30)', () => {
  afterEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('is not on the create form', () => {
    show(null);
    expect(screen.queryByLabelText(U.label)).toBeNull();
  });

  it('is shown LTR with the hint, and lower-cased on blur', () => {
    show(OMAR);
    expect(field().value).toBe('omar');
    expect(field().getAttribute('dir')).toBe('ltr');
    expect(field().getAttribute('autocapitalize')).toBe('off');
    expect(screen.getByText(U.hint)).toBeTruthy();
    type(' Ustadh.Omar ');
    fireEvent.blur(field());
    expect(field().value).toBe('ustadh.omar');
  });

  it('is disabled with the needs-login note when the teacher has no login', () => {
    show({ ...OMAR, profile_id: null, username: null });
    expect(field().disabled).toBe(true);
    expect(screen.getByText(U.needsLogin)).toBeTruthy();
  });

  it('sends the lower-cased username only when it changed', async () => {
    mockApi.onWrite(() => OMAR);
    show(OMAR);
    save();
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(body()).not.toHaveProperty('username');
    mockApi.clear('write');
    type('Ustadh.Omar');
    save();
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(body()).toHaveProperty('username', 'ustadh.omar');
  });

  it('sends null when cleared', async () => {
    mockApi.onWrite(() => OMAR);
    show(OMAR);
    type('');
    save();
    await waitFor(() => expect(body()).toHaveProperty('username', null));
  });

  it('an invalid username is not sent', () => {
    show(OMAR);
    type('AB-1234');
    save();
    expect(screen.getByText(U.invalid)).toBeTruthy();
    expect(mockApi.writes()).toHaveLength(0);
  });

  it.each([
    ['username_taken', U.taken],
    ['username_needs_login', U.needsLogin],
  ])('409 %s shows its text', async (code, text) => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code, message: code })));
    show(OMAR);
    type('omar2');
    save();
    expect(await screen.findByRole('alert')).toHaveProperty(
      'textContent',
      expect.stringContaining(text),
    );
  });

  it('403 for a teacher with a staff file names the right it needs', async () => {
    const refused = { code: 'permission_not_held', permission: 'staff.papers' };
    mockApi.onWrite(() => Promise.reject(new ApiError(403, refused)));
    show(OMAR);
    save();
    expect(await screen.findByText(t.users.needsRight['staff.papers'])).toBeTruthy();
  });
});
