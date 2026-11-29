import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen } from '@testing-library/react';
import { useState } from 'react';
import { vi } from 'vitest';
import { t, locale } from '@ab/web-kit';
import type { ThreadMediaItem } from '@/features/teaching/booking/draft/contract';
import type { InvoiceDraft } from '@/features/teaching/booking/draft/draft';
import { InvoiceField } from '@/features/teaching/booking/invoice/InvoiceField/InvoiceField';
import { mockCall } from '@ab/testing/mock-call';

/** The cycle the suite reads times in (test-setup saves 24 h). */
export const C12 = { cycle: '12', locale } as const;

export const mockApi = mockCall();
export const uploadToSignedUrl = vi.fn();

const PHONE = '+966501234567';
export const GOOD: InvoiceDraft = {
  source: 'upload',
  path: 'req-1/a.png',
  name: 'first.png',
  mime: 'image/png',
  preview: 'blob:first',
};
export const PHOTO: ThreadMediaItem = {
  message_id: 'a1111111-1111-4111-8111-111111111111',
  created_at: '2026-10-02T10:00:00.000Z',
  mime: 'image/jpeg',
  caption: null,
  expired: false,
};
export const file = (type: string, name = 'inv.png') =>
  new File([new Uint8Array(10)], name, { type });

/** The field with its value held by a parent, as the wizard does; `seen` records every onChange. */
export function renderField(initial: InvoiceDraft | null) {
  const seen: (InvoiceDraft | null)[] = [];
  function Host() {
    const [value, setValue] = useState(initial);
    return (
      <InvoiceField
        value={value}
        requestId="req-1"
        chatPhone={PHONE}
        onChange={(v) => {
          seen.push(v);
          setValue(v);
        }}
      />
    );
  }
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <Host />
    </QueryClientProvider>,
  );
  return seen;
}
export const choose = (f: File) =>
  fireEvent.change(screen.getByLabelText(t.booking.invoice.replace), { target: { files: [f] } });

export function stubInvoiceApi() {
  URL.createObjectURL = vi.fn(() => 'blob:second');
  mockApi.onWrite(() => ({
    bucket: 'invoices',
    path: 'req-1/b.png',
    token: 'tok',
    signed_url: 'https://x',
  }));
  mockApi.onRead(async ({ path }) =>
    path.endsWith('/media')
      ? [PHOTO]
      : {
          url: 'https://signed/photo',
          mime: 'image/jpeg',
          expires_at: '2026-10-03T10:00:00.000Z',
        },
  );
}

export function resetInvoiceApi() {
  mockApi.reset('write');
  mockApi.reset('read');
  uploadToSignedUrl.mockReset();
}
