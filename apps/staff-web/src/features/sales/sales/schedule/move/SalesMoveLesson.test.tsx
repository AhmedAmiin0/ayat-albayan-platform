import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { scheduleLesson } from '@/features/sales/sales/academy.fixtures';
import { renderWithQuery } from '@/features/sales/sales/academy.test-utils';
import { SalesLessonDrawer } from '@/features/sales/sales/schedule/SalesLessonDrawer';
import { SalesMoveLesson } from '@/features/sales/sales/schedule/move';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const granted = vi.hoisted(() => ({ keys: [] as string[] }));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({
    permissions: granted.keys,
    can: (p: string) => granted.keys.includes(p),
  }),
}));

const NOW = new Date('2026-10-12T14:00:00.000Z');
const a = t.sales.lessonActions;
// The owner's screenshot (2026-11-02): a confirmed trial, another family's, not over yet.
const TRIAL = scheduleLesson({
  id: 'a1000000-0000-4000-8000-000000000007',
  status: 'confirmed',
  trial: true,
});
const FREE = {
  starts_at: '2026-10-13T14:00:00.000Z',
  ends_at: '2026-10-13T14:30:00.000Z',
  conflicts: [],
};
const slots = { teacher_tz: 'Africa/Cairo', step_min: 30, slots: [FREE] };

function open(lesson = TRIAL) {
  renderWithQuery(<SalesLessonDrawer lesson={lesson} now={NOW} onClose={vi.fn()} />);
  return screen.getByRole('dialog', { name: 'سهيلة' });
}

beforeEach(() => {
  granted.keys = ['lessons.reschedule'];
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(NOW);
  mockApi.onRead(async ({ path }) => (path.includes('/slots') ? slots : {}));
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  mockApi.reset('write');
  mockApi.reset('read');
});

describe("the assistant's «تغيير الموعد» in the /sales drawer (owner 2026-11-02)", () => {
  it('with lessons.reschedule on an open lesson: the button, no «للاطلاع فقط»', () => {
    const drawer = open();
    expect(within(drawer).getByRole('button', { name: a.reschedule })).toBeTruthy();
    expect(within(drawer).queryByText(t.lessons.sheet.readOnly)).toBeNull();
  });

  it.each([
    ['without the key', [], TRIAL],
    [
      'on an ended lesson',
      ['lessons.reschedule'],
      { ...TRIAL, ends_at: '2026-10-12T13:00:00.000Z' },
    ],
    // A running lesson stays read-only with only the join button (e2e sales-double-role).
    [
      'on a running lesson',
      ['lessons.reschedule'],
      {
        ...TRIAL,
        starts_at: '2026-10-12T13:45:00.000Z',
        ends_at: '2026-10-12T14:30:00.000Z',
      },
    ],
  ])('hidden %s', (_case, keys, lesson) => {
    granted.keys = keys;
    const drawer = open(lesson);
    expect(within(drawer).queryByRole('button', { name: a.reschedule })).toBeNull();
    expect(within(drawer).getByText(t.lessons.sheet.readOnly)).toBeTruthy();
  });

  it('a lesson of two students: the move is for both, and the office takes one off', () => {
    const students = TRIAL.students.flatMap((s) => [s, { ...s, id: `${s.id}-2`, name: 'جود' }]);
    renderWithQuery(<SalesMoveLesson lesson={{ ...TRIAL, students }} />);
    fireEvent.click(screen.getByRole('button', { name: a.reschedule }));
    const { move, office } = t.lessons.everybody;
    const names = students.map((s) => s.name).join(t.common.listSeparator);
    expect(screen.getByText(move.replace('{names}', names))).toBeTruthy();
    expect(screen.getByText(office)).toBeTruthy();
  });

  it('her scoped slots naming the lesson, then her move route, then «تم»', async () => {
    mockApi.onWrite(() => ({
      id: 'a1000000-0000-4000-8000-00000000000e',
      starts_at: FREE.starts_at,
      status: 'scheduled',
    }));
    const drawer = open();
    fireEvent.click(within(drawer).getByRole('button', { name: a.reschedule }));
    fireEvent.click(await within(drawer).findByRole('button', { name: /5:00 م/ }));
    const url =
      mockApi
        .reads()
        .map((r): [string] => [r.path])
        .map((c) => c[0])
        .find((u) => u.includes('/slots')) ?? '';
    expect(url).toMatch(
      /^\/sales\/booking\/slots\?teacherId=tc1&.*studentIds=s1.*&lessonId=a1000000-0000-4000-8000-000000000007/,
    );
    fireEvent.click(within(drawer).getByRole('button', { name: t.lessons.rescheduleSubmit }));
    const body = { startsAt: FREE.starts_at };
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/sales/lessons/a1000000-0000-4000-8000-000000000007/reschedule',
        body: body,
      }),
    );
    expect(await within(drawer).findByText(t.lessons.rescheduled)).toBeTruthy();
  });

  it('the optional move reason goes in the body (docs/47)', async () => {
    mockApi.onWrite(() => ({
      id: 'a1000000-0000-4000-8000-00000000000e',
      starts_at: FREE.starts_at,
      status: 'scheduled',
    }));
    const drawer = open();
    fireEvent.click(within(drawer).getByRole('button', { name: a.reschedule }));
    fireEvent.click(await within(drawer).findByRole('button', { name: /5:00 م/ }));
    const field = within(drawer).getByLabelText(t.reschedule.reason);
    expect(within(drawer).getByText(t.reschedule.reasonHint)).toBeTruthy();
    fireEvent.change(field, { target: { value: ' سفر الأسرة ' } });
    fireEvent.click(within(drawer).getByRole('button', { name: t.lessons.rescheduleSubmit }));
    const body = { startsAt: FREE.starts_at, reason: 'سفر الأسرة' };
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/sales/lessons/a1000000-0000-4000-8000-000000000007/reschedule',
        body: body,
      }),
    );
  });
});
