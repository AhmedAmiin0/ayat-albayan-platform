import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer/LessonDrawer';
import {
  HUDA,
  MARYAM,
  STAND_INS,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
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

it('what was done and who is to be phoned stays longer than any other word', async () => {
  const lesson = { ...MARYAM.lesson, regular_teacher };
  const onDone = vi.fn();
  mockApi.onRead(({ path }) =>
    path.endsWith('/stand-ins') ? STAND_INS : new Promise(() => undefined),
  );
  mockApi.onWrite(() => MARYAM.lesson);
  renderLeave(<LessonDrawer lesson={lesson} onClose={vi.fn()} onDone={onDone} />);
  fireEvent.click(change() ?? document.body);
  const use = `${S.web.picker.use} ${HUDA.name}`;
  fireEvent.click(await screen.findByRole('button', { name: use }));
  const words = expect.stringContaining(S.change.done);
  await waitFor(() => expect(onDone).toHaveBeenCalledWith(words, 20_000));
});

it('the drawer of any other lesson is as it was', () => {
  show(MARYAM.lesson);
  expect(change()).toBeNull();
});
