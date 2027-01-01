import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import { courseTitle } from './course/course-draft';
import { COURSE_VIEW } from './course/course-fixture';
import { OPEN_SUB, paymentView, SALES_QUOTE, soldSub, student } from './sales-money-fixture';
import { SalesDoneStep } from './SalesDoneStep';
import { SalesMoneyFlow } from './SalesMoneyFlow';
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
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => false }),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const BLOCKED = { ...COURSE_VIEW, blocked: 'course_exists' as const };

describe('«احجز أيام الحلقات الآن» after the subscription and the transfer', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('right after «اشتراك جديد»: «احجز أيام الحلقات الآن», and closing it comes back to the transfer as typed', async () => {
    routeFetch(apiFetch, [
      ['/settings', {}],
      ['/sales/money/chat-receipts', []],
      ['/sales/booking/course', BLOCKED],
    ]);
    apiSend.mockImplementation((_m: string, path: string, body: unknown) =>
      Promise.resolve(path === '/sales/subscriptions' ? soldSub(body) : SALES_QUOTE),
    );
    renderWithClient(<SalesMoneyFlow start="subscribe" students={[student()]} onClose={vi.fn()} />);
    const subscribe = within(screen.getByRole('dialog', { name: t.salesMoney.newSubscription }));
    fireEvent.click(subscribe.getByRole('button', { name: t.salesMoney.saveSubscription }));
    fireEvent.click(await screen.findByRole('button', { name: t.booking.bookCourseDays }));
    const transfer = within(screen.getByRole('dialog', { name: t.salesMoney.stepTransfer }));
    fireEvent.change(transfer.getByLabelText(t.salesMoney.amount), { target: { value: '150' } });
    fireEvent.change(transfer.getByLabelText(t.salesMoney.note), {
      target: { value: 'دفعة أولى' },
    });
    fireEvent.click(transfer.getByRole('button', { name: t.booking.bookCourseDays }));
    const course = within(await screen.findByRole('dialog', { name: courseTitle(BLOCKED) }));
    expect(await course.findByText(t.booking.courseBlocked.course_exists)).toBeTruthy();
    expect(apiFetch).toHaveBeenCalledWith(`/sales/booking/course?studentId=${OPEN_SUB.student.id}`);
    fireEvent.click(course.getByRole('button', { name: t.common.close }));
    // The transfer stayed under the course: what she typed is still there.
    const back = within(await screen.findByRole('dialog', { name: t.salesMoney.stepTransfer }));
    expect(back.getByLabelText(t.salesMoney.amount)).toHaveProperty('value', '150');
    expect(back.getByLabelText(t.salesMoney.note)).toHaveProperty('value', 'دفعة أولى');
  });

  it('after the transfer too: «احجز أيام الحلقات الآن» on the result', () => {
    const onBookCourse = vi.fn();
    renderWithClient(
      <SalesDoneStep payment={paymentView()} onClose={vi.fn()} onBookCourse={onBookCourse} />,
    );
    fireEvent.click(screen.getByRole('button', { name: t.booking.bookCourseDays }));
    expect(onBookCourse).toHaveBeenCalled();
  });
});
