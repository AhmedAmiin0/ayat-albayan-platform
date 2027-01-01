import { mockCall } from '@ab/testing/mock-call';
import { screen } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer/LessonDrawer';
import { MARYAM } from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { renderLeave } from '@/test/leave-harness';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
  useRouter: () => undefined,
}));

const S = t.hr.standIn;
const regular_teacher = { ...MARYAM.lesson.teacher, display_name_ar: 'سارة حسن' };
const show = (lesson: typeof MARYAM.lesson) =>
  renderLeave(<LessonDrawer lesson={lesson} onClose={vi.fn()} onDone={vi.fn()} />);
const change = () => screen.queryByRole('button', { name: S.change.action });

beforeEach(() => {
  mockApi.reset();
  mockApi.onRead(() => new Promise(() => undefined));
  vi.useFakeTimers({ toFake: ['Date'], now: new Date('2027-01-10T09:00:00Z') });
});
afterEach(() => vi.useRealTimers());

it('the drawer of a lesson a stand-in holds says instead of whom, and lets it be changed', () => {
  show({ ...MARYAM.lesson, regular_teacher });
  expect(screen.getByText(S.insteadOf.replace('{name}', 'سارة حسن'))).toBeTruthy();
  expect(change()).toBeTruthy();
});

it('the drawer of any other lesson is as it was', () => {
  show(MARYAM.lesson);
  expect(change()).toBeNull();
});
