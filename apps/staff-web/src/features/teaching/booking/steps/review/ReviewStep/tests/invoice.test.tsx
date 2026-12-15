import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { emptyDraft, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import { ReviewStep } from '@/features/teaching/booking/steps/review/ReviewStep/ReviewStep';
import { ABRAR, SLOT, STUDENT_ID } from '@/features/teaching/booking/wizard-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const DRAFT: BookingDraft = {
  ...emptyDraft(),
  students: [{ id: STUDENT_ID, name: 'سهيلة', code: 'AB-0183' }],
  teacher: ABRAR,
  startsAt: SLOT,
  invoice: { source: 'whatsapp', messageId: 'm-1', mime: 'image/png', preview: null },
};

function renderReview() {
  const onInvoice = vi.fn();
  render(
    <QueryClientProvider client={new QueryClient()}>
      <ReviewStep
        draft={DRAFT}
        onMeetingLink={vi.fn()}
        onChangeSlot={vi.fn()}
        onInvoice={onInvoice}
        onBooked={vi.fn()}
        onPatch={vi.fn()}
      />
    </QueryClientProvider>,
  );
  return onInvoice;
}

afterEach(() => mockApi.reset('write'));

describe('ReviewStep invoice errors (R-PAY-03, R-MSG-06)', () => {
  it('shows the invoice summary row with «من المحادثة»', () => {
    renderReview();
    expect(screen.getByText(t.booking.invoice.label)).toBeTruthy();
    expect(screen.getByText(t.booking.invoice.fromChat)).toBeTruthy();
  });

  it('a makeup reads «موعد التعويض», not «أول حلقة»', () => {
    const makeup: BookingDraft = {
      ...DRAFT,
      kind: 'makeup',
      missed: { lessonId: 'l-1', startsAt: SLOT, teacherId: ABRAR.id, durationMin: 45 },
    };
    render(
      <QueryClientProvider client={new QueryClient()}>
        <ReviewStep
          draft={makeup}
          onMeetingLink={vi.fn()}
          onChangeSlot={vi.fn()}
          onInvoice={vi.fn()}
          onBooked={vi.fn()}
          onPatch={vi.fn()}
        />
      </QueryClientProvider>,
    );
    expect(screen.getByText(t.booking.makeup.timeLabel)).toBeTruthy();
    expect(screen.queryByText(t.booking.startsOn)).toBeNull();
    expect(
      screen.queryByText(new RegExp(t.booking.firstLesson.split('{when}')[0] ?? '')),
    ).toBeNull();
  });

  it.each([
    ['invoice_required', t.booking.error.invoice_required],
    ['media_expired', t.booking.error.media_expired],
    ['invoice_family', t.booking.error.invoice_family],
    ['invoice_family_missing', t.booking.error.invoice_family_missing],
    ['invoice_family_twice', t.booking.error.invoice_family_twice],
  ])('%s: says so in Arabic and sends the admin back to the invoice step', async (code, text) => {
    mockApi.onWrite(() =>
      Promise.reject(new ApiError(code === 'media_expired' ? 410 : 400, { code, message: code })),
    );
    const onInvoice = renderReview();
    fireEvent.click(screen.getByRole('button', { name: t.booking.submit }));
    expect((await screen.findByRole('alert')).textContent).toContain(text);
    fireEvent.click(screen.getByRole('button', { name: t.booking.invoice.upload }));
    expect(onInvoice).toHaveBeenCalledTimes(1);
  });

  it('a makeup refusal is worded without a way back to the invoice', async () => {
    mockApi.onWrite(() =>
      Promise.reject(new ApiError(409, { code: 'makeup_exists', message: 'makeup_exists' })),
    );
    renderReview();
    fireEvent.click(screen.getByRole('button', { name: t.booking.submit }));
    expect((await screen.findByRole('alert')).textContent).toBe(t.booking.error.makeup_exists);
    expect(screen.queryByRole('button', { name: t.booking.invoice.upload })).toBeNull();
  });
});
