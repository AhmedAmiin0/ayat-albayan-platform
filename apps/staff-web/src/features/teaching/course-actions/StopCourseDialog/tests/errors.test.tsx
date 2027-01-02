import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, expect, it, vi } from 'vitest';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import { ApiError, t } from '@ab/web-kit';
import { SUB } from '@/features/teaching/course-actions/course-actions-fixture';
import { StopCourseDialog } from '@/features/teaching/course-actions/StopCourseDialog/StopCourseDialog';
import { mockCall } from '@ab/testing/mock-call';

vi.mock('@/features/people/auth', async (orig) => ({
  ...(await orig<object>()),
  usePermissions: () => ({ permissions: ['subscriptions.refund'], can: () => true }),
}));
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

afterEach(() => {
  mockApi.reset('read');
  mockApi.reset('write');
});
const words = t.courseActions.stop;
const PREVIEW = {
  ...{ subscriptionId: SUB, futureLessons: 4, activeRules: 1, paid: 290, currency: 'SAR' },
  refund: { paid: 290, perLesson: 50, attended: 3, ratePercent: 100, charged: 150, refund: 140 },
  ...{ refundUnavailable: false, owe: { charged: 150, price: 400 }, stopped: null },
};

async function open() {
  mockApi.onRead(() => PREVIEW);
  renderWithClient(
    <StopCourseDialog studentId="s1" subscriptionId={SUB} onClose={vi.fn()} onDone={vi.fn()} />,
  );
  const dialog = within(screen.getByRole('dialog', { name: words.title }));
  await dialog.findByText(words.schedule);
  return dialog;
}
const confirm = () => screen.getByRole('button', { name: words.confirm });

it('shows a short reason under its field and sends nothing', async () => {
  const dialog = await open();
  fireEvent.click(confirm());
  const reason = dialog.getByLabelText(words.reason);
  await waitFor(() => expect(reason.getAttribute('aria-invalid')).toBe('true'));
  expect(dialog.getByText(words.reasonRequired)).toBeTruthy();
  expect(mockApi.writes()).toHaveLength(0);
});

it('shows an empty custom amount once on the form line', async () => {
  const dialog = await open();
  fireEvent.change(dialog.getByLabelText(words.reason), { target: { value: 'سفر' } });
  fireEvent.click(dialog.getByRole('radio', { name: words.withRefund }));
  fireEvent.click(dialog.getByRole('radio', { name: words.refundCustom }));
  fireEvent.click(confirm());
  await dialog.findByText(t.courseActions.errors.amount_required);
  expect(dialog.getAllByText(t.courseActions.errors.amount_required)).toHaveLength(1);
  expect(mockApi.writes()).toHaveLength(0);
});

it('shows a refusal on the form line', async () => {
  mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'nothing_to_stop' })));
  const dialog = await open();
  fireEvent.change(dialog.getByLabelText(words.reason), { target: { value: 'سفر' } });
  fireEvent.click(confirm());
  expect((await dialog.findByRole('alert')).textContent).toBe(t.courseActions.errors.generic);
});

it('a course another student shares: names who to take off first, and blocks the stop', async () => {
  const tie = { student: 'ليان', startsAt: '2026-11-04T14:00:00.000Z' };
  mockApi.onRead(() => {
    throw new ApiError(409, { code: 'course_unattributed', ...tie });
  });
  renderWithClient(
    <StopCourseDialog studentId="s1" subscriptionId={SUB} onClose={vi.fn()} onDone={vi.fn()} />,
  );
  expect((await screen.findByRole('alert')).textContent).toContain(tie.student);
  expect(confirm()).toHaveProperty('disabled', true);
});

it('a refusal without a name never speaks of another student’s family', async () => {
  mockApi.onRead(() => Promise.reject(new ApiError(409, { code: 'course_unattributed' })));
  renderWithClient(
    <StopCourseDialog studentId="s1" subscriptionId={SUB} onClose={vi.fn()} onDone={vi.fn()} />,
  );
  const refusal = (await screen.findByRole('alert')).textContent;
  expect(refusal).toBe(t.courseActions.errors.course_unattributed);
  expect(refusal).toContain('عدّلها من الجدول أولًا');
});
