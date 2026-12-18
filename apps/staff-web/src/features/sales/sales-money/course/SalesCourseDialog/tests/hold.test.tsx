import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ABRAR, next, pickSlot, pickWednesday } from '@/features/teaching/booking/wizard-fixture';
import { t } from '@ab/web-kit';
import { renderWithClient } from '@/features/messaging/inbox/testing/test-utils';
import {
  COURSE_STUDENT_ID,
  COURSE_VIEW,
  routeCourse,
} from '@/features/sales/sales-money/course/course-fixture';
import { SalesCourseDialog } from '@/features/sales/sales-money/course/SalesCourseDialog/SalesCourseDialog';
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
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const sent = () => apiSend.mock.calls.map(([method, path]) => `${String(method)} ${String(path)}`);

// Hold mode: unpaid with an open payment link, booking keeps a draft.
describe('«أيام الحلقات» before the payment', () => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-10-03T09:00:00.000Z'));
    apiSend.mockImplementation((_m: string, path: string) =>
      Promise.resolve(
        path === '/sales/booking/check' ? { conflicts: [] } : { state: 'draft', saved_at: 'x' },
      ),
    );
  });
  afterEach(() => {
    vi.useRealTimers();
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('says the picks wait for the payment, saves them as a draft (PUT), books nothing', async () => {
    routeCourse(apiFetch, { ...COURSE_VIEW, hold: true });
    renderWithClient(<SalesCourseDialog studentId={COURSE_STUDENT_ID} onClose={vi.fn()} />);
    expect(await screen.findByText(t.courseDraft.held)).toBeTruthy();
    const abrar = await screen.findByRole('radio', { name: new RegExp(ABRAR.display_name_ar) });
    await waitFor(() => expect(abrar).toHaveProperty('checked', true));
    await pickSlot();
    await pickWednesday();
    await screen.findByText(t.booking.seriesFree);
    next();
    const submit = screen.getByRole('button', { name: t.booking.submit });
    await waitFor(() => expect(submit.hasAttribute('disabled')).toBe(false));
    fireEvent.click(submit);
    expect(await screen.findByText(t.courseDraft.saved)).toBeTruthy();
    expect(sent()).toContain('PUT /sales/booking/course/draft');
    expect(sent()).not.toContain('POST /sales/booking');
  });
});
