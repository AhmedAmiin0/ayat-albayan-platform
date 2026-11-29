import type { ReactNode } from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog/CreateSubscriptionDialog';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { dateLabel } from '@/features/teaching/schedule';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', () => ({
  Link: (p: { children: ReactNode }) => <span>{p.children}</span>,
}));
vi.mock('@/features/people/auth', async (orig) => ({
  ...(await orig<object>()),
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

const UNPAID = '5b000000-0000-4000-8000-0000000000d2';
const FROM = '2030-01-20';
const UNTIL = '2030-01-19';
const overlap = (body: object) =>
  new ApiError(400, { code: 'renewal_overlaps_current', message: 'x', from: FROM, ...body });

function open(failure: ApiError) {
  mockApi.onRead(() => ({ subscriptionId: UNPAID, block: null, lessons: 0 }));
  mockApi.onWrite(async ({ method: _m, path }) => {
    if (path === '/subscriptions/quote') return WEEKLY.price_source;
    if (path === `/subscriptions/${UNPAID}/cancel`) return { ...WEEKLY, cancelled_lessons: 0 };
    throw failure;
  });
  render(
    <QueryClientProvider client={new QueryClient()}>
      <CreateSubscriptionDialog
        student={{ id: 'stu-1', name: 'سهيلة', code: 'AB-0183' }}
        onClose={vi.fn()}
        onSaved={vi.fn()}
      />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog', { name: t.subscriptions.new }));
  fireEvent.click(dialog.getByRole('button', { name: t.common.save }));
  return dialog;
}

describe('CreateSubscriptionDialog: the open package in the way', () => {
  beforeEach(() => {
    mockApi.reset('write');
    mockApi.reset('read');
  });

  it('400 overlap with an unpaid package: names the days, «start from» fills the date', async () => {
    const dialog = open(overlap({ id: UNPAID, status: 'unpaid', until: UNTIL }));
    const text = t.openPackage.overlapUnpaid
      .replace('{until}', dateLabel(UNTIL))
      .replace('{from}', dateLabel(FROM));
    expect((await dialog.findByRole('alert')).textContent).toContain(text);
    const start = t.openPackage.startFrom.replace('{from}', dateLabel(FROM));
    fireEvent.click(dialog.getByRole('button', { name: start }));
    const field = dialog.getByLabelText<HTMLInputElement>(t.subscriptions.startsOn);
    expect(field.value).toBe(FROM);
  });

  it('«cancel the unpaid package» opens the cancel dialog and clears the error after it', async () => {
    const dialog = open(overlap({ id: UNPAID, status: 'unpaid', until: UNTIL }));
    fireEvent.click(await dialog.findByRole('button', { name: t.openPackage.cancelUnpaid }));
    const confirm = within(
      await screen.findByRole('dialog', { name: t.subscriptions.cancel.title }),
    );
    const confirmButton = confirm.getByRole('button', {
      name: t.subscriptions.cancel.confirm,
    });
    await vi.waitFor(() => expect(confirmButton.hasAttribute('disabled')).toBe(false));
    fireEvent.click(confirmButton);
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: `/subscriptions/${UNPAID}/cancel`,
        body: { lessons: 0 },
      }),
    );
    await vi.waitFor(() => expect(dialog.queryByRole('alert')).toBeNull());
  });

  it('409 duplicate_open_package also offers cancelling the unpaid twin', async () => {
    const dialog = open(
      new ApiError(409, { code: 'duplicate_open_package', message: 'x', id: UNPAID }),
    );
    expect((await dialog.findByRole('alert')).textContent).toContain(t.openPackage.duplicate);
    fireEvent.click(dialog.getByRole('button', { name: t.openPackage.cancelUnpaid }));
    expect(await screen.findByRole('dialog', { name: t.subscriptions.cancel.title })).toBeTruthy();
  });

  it('a running package: the message with the days and no cancel', async () => {
    const dialog = open(overlap({ id: UNPAID, status: 'active', until: UNTIL }));
    const text = t.openPackage.overlap
      .replace('{until}', dateLabel(UNTIL))
      .replace('{from}', dateLabel(FROM));
    expect((await dialog.findByRole('alert')).textContent).toContain(text);
    expect(dialog.queryByRole('button', { name: t.openPackage.cancelUnpaid })).toBeNull();
  });
});
