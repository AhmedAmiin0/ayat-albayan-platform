import type { LessonView, PlacePreview } from '@ab/schedule';
import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import {
  drawerClient,
  guidOf,
  JOUD,
  lesson,
  SUHAILA,
} from '@/features/teaching/schedule/lesson/lesson-fixture';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const held = vi.hoisted(() => ({ list: ['booking.write'] }));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: held.list, can: (p: string) => held.list.includes(p) }),
}));

const words = t.lessons.place;
const PREVIEW: PlacePreview = {
  ...{ remaining: 4, owner: false, family_told: true },
  package: {
    ...{ lessons_left: 6, lessons_total: 8, starts_on: '2026-10-10', early: false },
    booked: { one: 1, remaining: 1 },
  },
  has_files: { one: false, remaining: false },
};
const LEFT = words.packageLeft.replace('{left}', '6').replace('{booked}', '1');
const LAYAN = {
  ...{ id: guidOf('s-9'), name: 'ليان', code: 'AB-0199', status: 'active', program: 'quran' },
  ...{ tz: 'Asia/Riyadh', created_at: '2026-01-01T00:00:00Z', teacher_name: null },
  ...{ guardian_name: 'أم ليان', guardian_phone: '+966500090099' },
};
const ONE = lesson({ id: guidOf('l-1'), students: [{ ...SUHAILA, id: guidOf('s-1') }] });
const TWO = { ...ONE, students: [...ONE.students, { ...JOUD, id: guidOf('s-2') }] };

function open(shown: LessonView, preview: PlacePreview = PREVIEW) {
  mockApi.onRead(({ path }) => {
    if (path.includes('/student-places')) return preview;
    return { items: [LAYAN], total: 1, page: 1, pageSize: 25 };
  });
  const onDone = vi.fn();
  render(
    <QueryClientProvider client={drawerClient()}>
      <LessonDrawer lesson={shown} onClose={vi.fn()} onDone={onDone} />
    </QueryClientProvider>,
  );
  return onDone;
}
const click = (name: string | RegExp) => fireEvent.click(screen.getByRole('button', { name }));

async function pickLayan() {
  click(words.add);
  fireEvent.change(screen.getByRole('textbox', { name: t.common.search }), {
    target: { value: 'ليان' },
  });
  fireEvent.click(await screen.findByRole('button', { name: /ليان/ }, { timeout: 2000 }));
  await screen.findByRole('radio', { name: words.counted });
}

describe('the students of a booked lesson (R-SCH-13)', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-10-01T00:00:00.000Z') });
  });
  afterEach(() => {
    vi.useRealTimers();
    mockApi.reset('write');
    held.list = ['booking.write'];
  });

  it('adds a found student to all the remaining lessons, on their package unless told not to', async () => {
    const onDone = open(ONE);
    await pickLayan();
    expect(screen.getByText(LEFT)).toBeTruthy();
    expect(screen.getByText(words.told)).toBeTruthy();
    const counted = screen.getByRole<HTMLInputElement>('radio', { name: words.counted });
    expect(counted.checked).toBe(true);
    fireEvent.click(screen.getByRole('radio', { name: t.lessons.scope.rule }));
    expect(screen.getByText(/يشمل ذلك 4 حلقات/)).toBeTruthy();
    fireEvent.click(screen.getByRole('radio', { name: words.free }));
    expect(screen.queryByText(LEFT)).toBeNull();
    mockApi.onWrite(() => ({ lessons: 4, family_told: true }));
    click(words.addSubmit);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(words.added));
    expect(mockApi.writes()[0]).toMatchObject({
      path: `/lessons/${ONE.id}/students`,
      body: { studentId: LAYAN.id, scope: 'remaining', counted: false, seen: { lessons: 4 } },
    });
  });

  it('says plainly when there is no running package, and when the family is not told', async () => {
    open(ONE, { ...PREVIEW, remaining: null, package: null, family_told: false });
    await pickLayan();
    expect(screen.getByText(words.packageNone)).toBeTruthy();
    expect(screen.getByText(words.notTold)).toBeTruthy();
    expect(screen.getByText(words.oneOnly)).toBeTruthy();
    expect(screen.queryByRole('radio', { name: t.lessons.scope.rule })).toBeNull();
  });

  it('a refusal says why and keeps the choice', async () => {
    open(ONE);
    await pickLayan();
    mockApi.onWrite(() => {
      throw new ApiError(409, { code: 'course_paused' });
    });
    click(words.addSubmit);
    expect((await screen.findByRole('alert')).textContent).toBe(words.error.course_paused);
    expect(screen.getByRole('radio', { name: words.counted })).toBeTruthy();
  });

  it('takes one of two students off, and asks nothing about money', async () => {
    const onDone = open(TWO);
    click(words.remove);
    fireEvent.click(screen.getByRole('radio', { name: /جود/ }));
    await screen.findByText(words.removeNotTold);
    expect(screen.queryByRole('radio', { name: words.counted })).toBeNull();
    mockApi.onWrite(() => ({ lessons: 1, family_told: false }));
    click(words.removeSubmit);
    await waitFor(() => expect(onDone).toHaveBeenCalledWith(words.removed));
    expect(mockApi.writes()[0]).toMatchObject({
      path: `/lessons/${ONE.id}/students/remove`,
      body: { studentId: guidOf('s-2'), scope: 'one' },
    });
  });

  it('no button without the right to book, after the start, or to take off the last student', () => {
    open(ONE);
    expect(screen.queryByRole('button', { name: words.remove })).toBeNull();
    expect(screen.getByRole('button', { name: words.add })).toBeTruthy();
  });

  it.each([
    ['without the right to book', { list: [] as string[], starts_at: ONE.starts_at }],
    ['once it began', { list: ['booking.write'], starts_at: '2026-09-30T00:00:00.000Z' }],
  ])('no button %s', (_name, { list, starts_at }) => {
    held.list = list;
    open({ ...TWO, starts_at });
    expect(screen.queryByRole('button', { name: words.add })).toBeNull();
    expect(screen.queryByRole('button', { name: words.remove })).toBeNull();
  });
});
