import { counted } from '@ab/core';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ApiError, t } from '@ab/web-kit';
import { ChangeTeacherDialog } from './ChangeTeacherDialog';
import {
  NEW_T,
  NOW,
  OLD_T,
  routeCourse,
  routeSend,
  SUB,
  SUN,
  TEACHERS,
} from './course-actions-fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const words = t.courseActions;

async function open(subscriptionId: string | null = SUB) {
  const onDone = vi.fn();
  renderWithClient(
    <ChangeTeacherDialog
      studentId="s1"
      subscriptionId={subscriptionId ?? undefined}
      mode="admin"
      onClose={vi.fn()}
      onDone={onDone}
    />,
  );
  const select = await screen.findByLabelText<HTMLSelectElement>(words.teacher.pick);
  return { onDone, select };
}

describe('ChangeTeacherDialog «تغيير المعلم» (owner 2026-10-30)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(NOW));
    routeCourse(apiFetch);
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('offers every teacher but the current one; «من تاريخ» defaults to the next lesson', async () => {
    const { select } = await open();
    const values = Array.from(select.options).map((o) => o.value);
    expect(values).toEqual(['', NEW_T]);
    expect(values).not.toContain(OLD_T);
    expect(screen.getByLabelText<HTMLInputElement>(words.from).value).toBe('2026-10-04');
    expect(screen.getByRole('button', { name: t.booking.next }).hasAttribute('disabled')).toBe(
      true,
    );
  });

  it('a girl with a man teacher: only women are offered, and the page says why', async () => {
    const [hers, woman] = TEACHERS;
    const girl = { girl_list: 'women_only' };
    routeCourse(apiFetch, [
      { ...hers, ...girl, gender: 'male', current_man: true },
      { ...woman, ...girl, gender: 'female' },
    ]);
    const { select } = await open();
    expect(Array.from(select.options).map((o) => o.textContent)).toEqual(['—', 'مريم']);
    expect(screen.getByText(t.genderRule.listNote)).toBeTruthy();
    expect(screen.getByText('أبرار')).toBeTruthy();
  });

  it('a student whose card knows no package: the route takes the current one', async () => {
    const { select } = await open(null);
    expect(apiFetch).toHaveBeenCalledWith('/students/s1/course-teacher/change');
    expect(Array.from(select.options).map((o) => o.value)).toEqual(['', NEW_T]);
  });

  it('no current package after all: the dialog says so', async () => {
    apiFetch.mockRejectedValue(new ApiError(404, { code: 'subscription_not_found' }));
    renderWithClient(
      <ChangeTeacherDialog studentId="s1" mode="admin" onClose={vi.fn()} onDone={vi.fn()} />,
    );
    expect(await screen.findByText(words.errors.subscription_not_found)).toBeTruthy();
  });

  it('same days: checks and saves with the new teacher from the next lesson', async () => {
    routeSend(apiSend);
    const { onDone, select } = await open();
    fireEvent.change(select, { target: { value: NEW_T } });
    fireEvent.click(screen.getByRole('button', { name: t.booking.next }));
    expect(await screen.findByText(counted(t.booking.courseChange.remaining, 5))).toBeTruthy();
    // The review names the new teacher, and so does the result.
    expect(screen.getByText(/^المعلم الجديد: /)).toBeTruthy();
    const check = apiSend.mock.calls.find(
      ([, p]) => p === '/students/s1/course-teacher/change/check',
    );
    expect(check?.[2]).toMatchObject({
      subscriptionId: SUB,
      teacherId: NEW_T,
      byday: [0, 3],
      startsAt: SUN,
    });
    fireEvent.click(screen.getByRole('button', { name: t.booking.courseChange.submit }));
    const done = expect.stringContaining(words.teacher.done);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(done));
    expect(apiSend).toHaveBeenCalledWith(
      'POST',
      '/students/s1/course-teacher/change',
      expect.objectContaining({
        teacherId: NEW_T,
        clientRequestId: expect.any(String),
      }),
    );
  });

  it('a refused check names its code (teacher_inactive)', async () => {
    apiSend.mockRejectedValue(new ApiError(409, { code: 'teacher_inactive' }));
    const { select } = await open();
    fireEvent.change(select, { target: { value: NEW_T } });
    fireEvent.click(screen.getByRole('button', { name: t.booking.next }));
    expect(await screen.findByText(words.errors.teacher_inactive)).toBeTruthy();
  });
});
