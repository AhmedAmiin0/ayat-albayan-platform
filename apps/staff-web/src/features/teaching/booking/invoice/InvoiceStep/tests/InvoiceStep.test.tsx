import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { emptyDraft, type BookingDraft } from '@/features/teaching/booking/draft/draft';
import { InvoiceStep } from '@/features/teaching/booking/invoice/InvoiceStep';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const OWN = '+966501234567';
const REEM_PHONE = '+201001234567';
const MESSAGE_ID = 'a1111111-1111-4111-8111-111111111111';
const PDF = {
  message_id: MESSAGE_ID,
  created_at: '2026-10-02T10:00:00.000Z',
  mime: 'application/pdf',
  caption: null,
  expired: false,
};
const UPLOAD = {
  source: 'upload',
  path: 'r/a.png',
  name: 'a.png',
  mime: 'image/png',
  preview: null,
} as const;
const PDF_CARD = new RegExp(t.booking.invoice.chatPdfCard.split('{time}')[0] ?? '');
const familyLabel = t.booking.invoice.familyLabel.replace('{name}', 'أم ريم');

const GROUP: BookingDraft = {
  ...emptyDraft(),
  chatPhone: OWN,
  students: [
    { id: 's-1', name: 'سهيلة', code: 'AB-0183' },
    { id: 's-2', name: 'ريم', code: 'AB-0190' },
  ],
  guests: [{ id: 's-2', guardianName: 'أم ريم', guardianPhone: REEM_PHONE }],
};

function renderStep(draft: BookingDraft) {
  mockApi.onRead(async ({ path }) =>
    path.endsWith('/media') ? [PDF] : { url: 'https://signed/x' },
  );
  const onChange = vi.fn();
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  render(
    <QueryClientProvider client={client}>
      <InvoiceStep draft={draft} chatPhone={OWN} onChange={onChange} />
    </QueryClientProvider>,
  );
  return onChange;
}

afterEach(() => mockApi.reset('read'));

describe('InvoiceStep of a group lesson (R-PAY-03)', () => {
  it('one family: one invoice, as before', () => {
    renderStep({ ...GROUP, students: GROUP.students.slice(0, 1) });
    expect(screen.getAllByText(t.booking.invoice.label)).toHaveLength(1);
    expect(screen.queryByText(t.booking.invoice.eachFamily)).toBeNull();
  });

  it('asks each other family for its own invoice from that family’s chat', async () => {
    const onChange = renderStep(GROUP);
    expect(screen.getByText(t.booking.invoice.eachFamily)).toBeTruthy();
    const family = within(screen.getByRole('group', { name: familyLabel }));
    fireEvent.click(family.getByRole('button', { name: t.booking.invoice.fromChat }));
    fireEvent.click(await screen.findByRole('button', { name: PDF_CARD }));
    expect(mockApi.reads()).toContainEqual({
      method: 'GET',
      path: `/threads/${encodeURIComponent(REEM_PHONE)}/media`,
    });
    expect(onChange).toHaveBeenCalledWith({
      familyInvoices: {
        [REEM_PHONE]: {
          source: 'whatsapp',
          messageId: MESSAGE_ID,
          mime: 'application/pdf',
          preview: null,
        },
      },
    });
  });

  it('the first family’s invoice stays the draft’s own', () => {
    const onChange = renderStep({ ...GROUP, invoice: UPLOAD });
    const first = within(screen.getByRole('group', { name: t.booking.invoice.label }));
    fireEvent.click(first.getByRole('button', { name: t.booking.invoice.remove }));
    expect(onChange).toHaveBeenCalledWith({ invoice: null });
  });

  it('removing a family’s invoice keeps the step waiting for it', () => {
    const onChange = renderStep({ ...GROUP, familyInvoices: { [REEM_PHONE]: UPLOAD } });
    const family = within(screen.getByRole('group', { name: familyLabel }));
    fireEvent.click(family.getByRole('button', { name: t.booking.invoice.remove }));
    expect(onChange).toHaveBeenCalledWith({ familyInvoices: {} });
  });
});
