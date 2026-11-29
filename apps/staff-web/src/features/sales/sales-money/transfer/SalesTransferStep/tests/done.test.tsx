import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { renderWithClient, routeFetch } from '@/features/messaging/inbox/testing/test-utils';
import {
  CHAT_RECEIPTS,
  MSG_IMG,
  OPEN_SUB,
  paymentView,
  student,
} from '@/features/sales/sales-money/sales-money-fixture';
import { SalesMoneyFlow } from '@/features/sales/sales-money/SalesMoneyFlow';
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

const PATH = `receipts/${OPEN_SUB.id}/chat.jpg`;

function open(status: 'active' | 'trial' = 'active') {
  routeFetch(apiFetch, [
    ['/settings', {}],
    [
      `/sales/money/chat-receipts/${MSG_IMG}`,
      { url: 'https://signed/thumb.jpg', expires_at: '2026-10-12T10:00:00Z', mime: 'image/jpeg' },
    ],
    ['/sales/money/chat-receipts?', CHAT_RECEIPTS],
  ]);
  apiSend.mockImplementation(async (_m: string, path: string) =>
    path === '/sales/payments/receipt-from-chat' ? { receipt_path: PATH } : paymentView(status),
  );
  renderWithClient(
    <SalesMoneyFlow
      start="transfer"
      students={[student({ open: [OPEN_SUB] })]}
      onClose={vi.fn()}
    />,
  );
  const dialog = within(screen.getByRole('dialog', { name: t.salesMoney.stepTransfer }));
  const save = () =>
    fireEvent.click(dialog.getByRole('button', { name: t.salesMoney.saveTransfer }));
  return { dialog, save };
}

describe('step 2 «سجّل التحويل البنكي»: what the saved transfer shows (R-ASST-04)', () => {
  afterEach(() => {
    apiFetch.mockReset();
    apiSend.mockReset();
  });

  it('success: «أصبح الطالب مشتركًا» and a link to «مدفوعاتي»', async () => {
    const { dialog, save } = open('active');
    fireEvent.click(dialog.getByRole('button', { name: t.salesMoney.receiptFromChat }));
    fireEvent.click(await dialog.findByRole('button', { name: (n) => n.startsWith('تحويل') }));
    await dialog.findByText(t.salesMoney.attachmentN.replace('{n}', '1'));
    save();
    const done = within(await screen.findByRole('dialog', { name: t.salesMoney.becameSubscribed }));
    expect(done.getByRole('link', { name: t.salesMoney.openMyPayments }).getAttribute('href')).toBe(
      '/sales/earnings?view=payments',
    );
  });

  it('a student not active yet: «تم تسجيل التحويل»', async () => {
    const { dialog, save } = open('trial');
    fireEvent.click(dialog.getByRole('button', { name: t.salesMoney.receiptFromChat }));
    fireEvent.click(await dialog.findByRole('button', { name: (n) => n.startsWith('تحويل') }));
    await dialog.findByText(t.salesMoney.attachmentN.replace('{n}', '1'));
    save();
    expect(await screen.findByRole('dialog', { name: t.salesMoney.transferSaved })).toBeTruthy();
  });
});
