import type { LessonView } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { answered, FATMA, lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import {
  RescheduleForm,
  type RescheduleFormProps,
} from '@/features/teaching/schedule/reschedule/RescheduleForm';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const LEAVE = 'f8000000-0000-4000-8000-000000000001';
const FREE = '2026-10-06T14:00:00.000Z'; // Tue 17:00 Riyadh
const SLOTS = {
  teacher_tz: 'Africa/Cairo',
  step_min: 45,
  slots: [{ starts_at: FREE, ends_at: FREE, conflicts: [] }],
};
const L = answered(lesson({ id: 'l-1' }));
const REGULAR = answered(lesson({ teacher: FATMA })).teacher;

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
  mockApi.onRead(() => SLOTS);
  mockApi.onWrite(() => L);
});
afterEach(() => {
  vi.useRealTimers();
  mockApi.reset();
});

function renderForm(moved: LessonView, more: Partial<RescheduleFormProps> = {}) {
  return render(
    <QueryClientProvider client={new QueryClient()}>
      <RescheduleForm lesson={moved} onBack={vi.fn()} onDone={vi.fn()} {...more} />
    </QueryClientProvider>,
  );
}
const fromLeave = { timeOffId: LEAVE, onRefused: vi.fn(), onUntold: vi.fn() };
const submit = () => screen.getByRole('button', { name: t.lessons.rescheduleSubmit });
async function pickFree() {
  const day = await screen.findByRole('region', { name: new RegExp(`^${t.enums.weekday[2]} `) });
  fireEvent.click(within(day).getByRole('button', { name: /5:00 م/ }));
}
const sent = async () => {
  await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
  return mockApi.writes()[0]?.body;
};
const teachersAsked = () =>
  mockApi.reads().map(({ path }) => new URL(path, 'http://x').searchParams.get('teacherId'));

describe('a move from the page of a leave (docs/83 §5.3)', () => {
  it('names the leave and the hour the sender saw', async () => {
    renderForm(L, { fromLeave });
    await pickFree();
    fireEvent.click(submit());
    expect(await sent()).toMatchObject({ timeOffId: LEAVE, expectedStartsAt: L.starts_at });
  });

  it('from the schedule it names neither', async () => {
    renderForm(L);
    await pickFree();
    fireEvent.click(submit());
    expect(await sent()).toEqual({ scope: 'one', startsAt: FREE });
  });

  it('its way out says where it goes: back, and to the lesson only from the schedule', () => {
    const back = (name: string) => screen.queryByRole('button', { name });
    const { unmount } = renderForm(L, { fromLeave, backLabel: t.common.back });
    expect(back(t.common.back)).toBeTruthy();
    expect(back(t.lessons.back)).toBeNull();
    unmount();
    renderForm(L);
    expect(back(t.lessons.back)).toBeTruthy();
  });

  it.each([true, false])('says what the server did with the news: told %s', async (told) => {
    const [onDone, onUntold] = [vi.fn(), vi.fn()];
    mockApi.onWrite(() => ({ ...L, told }));
    renderForm(L, { fromLeave: { ...fromLeave, onUntold }, onDone });
    await pickFree();
    fireEvent.click(submit());
    await waitFor(() => expect([...onDone.mock.calls, ...onUntold.mock.calls]).toHaveLength(1));
    expect(onDone.mock.calls).toEqual(told ? [[t.lessons.rescheduled]] : []);
  });

  it('a refusal is told to that page', async () => {
    const onRefused = vi.fn();
    const decided = new ApiError(409, { code: 'leave_decided' });
    mockApi.onWrite(() => Promise.reject(decided));
    renderForm(L, { fromLeave: { ...fromLeave, onRefused } });
    await pickFree();
    fireEvent.click(submit());
    await waitFor(() => expect(onRefused).toHaveBeenCalledWith(decided));
  });
});

describe('«this and later» from a stand-in’s lesson (docs/83 §5.4)', () => {
  const held = { ...L, regular_teacher: REGULAR };
  const later = () => screen.getByRole('radio', { name: t.lessons.scope.rule });

  it('shows the free hours of the regular teacher and books with them', async () => {
    renderForm(held);
    await pickFree();
    expect(teachersAsked()).toEqual([L.teacher.id]);
    fireEvent.click(later());
    await waitFor(() => expect(teachersAsked()).toEqual([L.teacher.id, REGULAR.id]));
    await pickFree();
    fireEvent.click(submit());
    expect(await sent()).toMatchObject({ scope: 'rule', newRule: { teacherId: REGULAR.id } });
  });

  it('an hour picked with one teacher is not kept for the other', async () => {
    renderForm(held);
    await pickFree();
    expect(submit()).toHaveProperty('disabled', false);
    fireEvent.click(later());
    expect(submit()).toHaveProperty('disabled', true);
  });

  it('a lesson of its own teacher keeps the picked hour, as before', async () => {
    renderForm(L);
    await pickFree();
    fireEvent.click(later());
    expect(submit()).toHaveProperty('disabled', false);
    expect(new Set(teachersAsked())).toEqual(new Set([L.teacher.id]));
  });
});
