import type { LessonView } from '@ab/schedule';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { cleanup, fireEvent, render, screen, within } from '@testing-library/react';
import type { ReactNode } from 'react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { InvoiceView } from '@/features/teaching/booking/draft/contract';
import { t } from '@ab/web-kit';
import { lesson } from '@/features/teaching/schedule/lesson/lesson-fixture';
import { LessonDrawer } from '@/features/teaching/schedule/lesson/LessonDrawer/LessonDrawer';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: ({
    to,
    search,
    children,
  }: {
    to: string;
    search: Record<string, string>;
    children: ReactNode;
  }) => <a href={`${to}?${new URLSearchParams(search)}`}>{children}</a>,
  // ReportLink (shown once the lesson is past) asks for the router; none is mounted here.
  useRouter: () => undefined,
}));

const INVOICE: InvoiceView = {
  id: 'e3333333-3333-4333-8333-333333333333',
  rule_id: 'e1111111-1111-4111-8111-111111111111',
  kind: 'package',
  mime: 'application/pdf',
  size_bytes: 9,
  source: 'whatsapp',
  created_at: '2026-10-03T09:00:00.000Z',
  students: [],
};

const LESSON_FILES = /^\/lessons\/[^/]+\/files$/;
const noAssets = (path: string) => ({
  lesson_id: path.split('/')[2],
  starts_at: '2026-10-03T09:00:00.000Z',
  ends_at: '2026-10-03T10:00:00.000Z',
  students: [],
  recordings: [],
  reports: [],
  files: [],
});

function renderDrawer(l: LessonView, invoices: InvoiceView[] = []) {
  mockApi.onRead(async ({ path }) => {
    if (path.startsWith('/invoices?')) return invoices;
    if (path === '/messaging/templates') return [];
    if (LESSON_FILES.test(path)) return noAssets(path);
    return { url: 'https://signed/inv', expires_at: '2026-10-03T10:00:00.000Z' };
  });
  render(
    <QueryClientProvider
      client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}
    >
      <LessonDrawer lesson={l} onClose={vi.fn()} onDone={vi.fn()} />
    </QueryClientProvider>,
  );
}

afterEach(() => mockApi.reset('read'));

describe('LessonDrawer invoice row (R-PAY-03, admin only)', () => {
  it('shows «الفاتورة» for the booking’s rule and opens it', async () => {
    renderDrawer(lesson({ rule_id: 'r-1' }), [INVOICE]);
    const open = await screen.findByRole('button', { name: t.booking.invoice.view });
    expect(mockApi.reads()).toContainEqual({ method: 'GET', path: '/invoices?ruleId=r-1' });
    fireEvent.click(open);
    const dialog = await screen.findByRole('dialog', { name: new RegExp(t.booking.invoice.label) });
    expect(
      (await within(dialog).findByTitle(new RegExp(t.booking.invoice.label))).getAttribute('src'),
    ).toBe('https://signed/inv');
  });

  it('asks nothing for a trial, and shows nothing when there is no invoice', async () => {
    renderDrawer(lesson({ trial: true }));
    expect(mockApi.reads()).not.toContainEqual({
      method: 'GET',
      path: expect.stringContaining('/invoices'),
    });
    cleanup();
    renderDrawer(lesson());
    await vi.waitFor(() =>
      expect(mockApi.reads()).toContainEqual({
        method: 'GET',
        path: expect.stringContaining('/invoices'),
      }),
    );
    expect(screen.queryByRole('button', { name: t.booking.invoice.view })).toBeNull();
  });
});
