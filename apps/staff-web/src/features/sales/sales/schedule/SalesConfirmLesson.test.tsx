import { cleanup, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { scheduleLesson } from '@/features/sales/sales/academy.fixtures';
import { renderWithQuery } from '@/features/sales/sales/academy.test-utils';
import { SalesLessonDrawer } from './SalesLessonDrawer';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
const granted = vi.hoisted(() => ({ confirm: true }));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({
    permissions: [],
    can: (p: string) => p === 'lessons.confirm' && granted.confirm,
  }),
}));

const NOW = new Date('2026-10-12T14:00:00.000Z');
const a = t.sales.lessonActions;
// Another family's lesson (sales confirms any lesson), scheduled, 15:00–15:30Z.
const LESSON = scheduleLesson({ id: 'a1000000-0000-4000-8000-000000000009', status: 'scheduled' });

function open(lesson = LESSON) {
  // Confirm exists only while the academy requires a confirmation.
  renderWithQuery(<SalesLessonDrawer lesson={lesson} now={NOW} onClose={vi.fn()} />, true);
  return screen.getByRole('dialog', { name: 'سهيلة' });
}

beforeEach(() => {
  granted.confirm = true;
});
afterEach(() => {
  cleanup();
  mockApi.reset('write');
});

describe('sales «تأكيد الحلقة» in the lesson drawer', () => {
  it('scheduled, not ended, with lessons.confirm: confirms, then reads «مؤكدة»', async () => {
    mockApi.onWrite(() => ({
      id: 'a1000000-0000-4000-8000-000000000009',
      starts_at: LESSON.starts_at,
      status: 'confirmed',
    }));
    const drawer = open();
    expect(within(drawer).queryByText(t.lessons.sheet.readOnly)).toBeNull();
    fireEvent.click(within(drawer).getByRole('button', { name: a.confirm }));
    await waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/sales/lessons/a1000000-0000-4000-8000-000000000009/confirm',
        body: undefined,
      }),
    );
    expect(await within(drawer).findByText(a.confirmed)).toBeTruthy();
    expect(within(drawer).getByText(t.enums.lessonStatus.confirmed)).toBeTruthy();
    expect(within(drawer).queryByRole('button', { name: a.confirm })).toBeNull();
  });

  it.each([
    ['a confirmed lesson', scheduleLesson({ status: 'confirmed' }), true],
    ['an ended lesson', { ...LESSON, ends_at: '2026-10-12T13:00:00.000Z' }, true],
    ['no lessons.confirm', LESSON, false],
  ])('hidden for %s (still «للاطلاع فقط»)', (_case, lesson, holds) => {
    granted.confirm = holds;
    const drawer = open(lesson);
    expect(within(drawer).queryByRole('button', { name: a.confirm })).toBeNull();
    expect(within(drawer).getByText(t.lessons.sheet.readOnly)).toBeTruthy();
  });

  it.each([
    ['lesson_ended', a.confirmEnded],
    ['invalid_transition', a.confirmInvalid],
  ])("a %s refusal reads in the confirm's words", async (code, text) => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code })));
    const drawer = open();
    fireEvent.click(within(drawer).getByRole('button', { name: a.confirm }));
    expect(await within(drawer).findByText(text)).toBeTruthy();
    expect(within(drawer).queryByText(a.confirmed)).toBeNull();
  });
});
