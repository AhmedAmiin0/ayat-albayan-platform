import { QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { RecordPaymentDialog } from '@/features/finance/payments/record/RecordPaymentDialog';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const open = (subscription?: typeof WEEKLY) => {
  render(
    <QueryClientProvider client={appClient()}>
      <RecordPaymentDialog
        {...(subscription ? { subscription } : { student: WEEKLY.student })}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    </QueryClientProvider>,
  );
  return within(screen.getByRole('dialog'));
};

describe('the payment window says what it does', () => {
  beforeEach(() => {
    mockApi.reset();
    mockApi.onWrite(() => new Promise(() => undefined));
  });

  it.each([
    ['without a file it saves', false, t.common.saving],
    ['with a file it uploads', true, t.payments.uploading],
  ])('%s, and can not be closed meanwhile', async (_what, withFile, words) => {
    const dialog = open(WEEKLY);
    const slip = new File([new Uint8Array(16)], 'slip.jpg', { type: 'image/jpeg' });
    const files = withFile ? [slip] : [];
    fireEvent.change(dialog.getByLabelText(t.payments.attachmentsAdd), { target: { files } });
    fireEvent.click(dialog.getByRole('button', { name: t.payments.record }));
    expect(await dialog.findByRole('button', { name: words })).toBeTruthy();
    expect(dialog.getByRole('button', { name: t.common.close }).matches(':disabled')).toBe(true);
  });

  it('a student whose packages could not be read: a button reads them again', async () => {
    mockApi.onRead(() => Promise.reject(new TypeError('no answer')));
    const dialog = open();
    const again = await dialog.findByRole('button', { name: t.common.retry }, { timeout: 9000 });
    mockApi.onRead(() => ({ items: [WEEKLY], total: 1, page: 1, pageSize: 100 }));
    fireEvent.click(again);
    const packages = () =>
      dialog.getByRole('combobox', { name: new RegExp(t.payments.mobile.chooseSubscription) });
    await vi.waitFor(() => expect(packages()).toHaveProperty('value', WEEKLY.id));
    expect(dialog.queryByRole('button', { name: t.common.retry })).toBeNull();
  }, 15_000);
});
