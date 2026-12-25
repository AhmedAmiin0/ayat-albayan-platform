import { onlineManager, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { soldPackage } from '@ab/money/testing';
import { studentListItemFixture } from '@ab/shared/testing';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { CreateSubscriptionDialog } from '@/features/finance/subscriptions/create/CreateSubscriptionDialog';
import { WEEKLY } from '@/features/finance/subscriptions/money-fixture';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import {
  INITIAL_PRICING,
  type PricingForm,
} from '@/features/finance/subscriptions/create/pricing-form';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const { student } = WEEKLY;
const client = { now: appClient() };
const never = () => new Promise<never>(() => undefined);
const saves = (answer: (body: unknown) => unknown) =>
  mockApi.onWrite(({ path, body }) =>
    path === '/subscriptions/quote' ? WEEKLY.price_source : answer(body),
  );
const row = studentListItemFixture({ id: student.id, name: student.name });

afterEach(() => onlineManager.setOnline(true));
beforeEach(() => {
  mockApi.reset();
  client.now = appClient();
  mockApi.onRead(() => ({ items: [row], total: 1, page: 1, pageSize: 20 }));
});

function open(preset: { student?: typeof student; initial?: PricingForm } = { student }) {
  const onClose = vi.fn();
  const onSaved = vi.fn();
  const { unmount } = render(
    <QueryClientProvider client={client.now}>
      <CreateSubscriptionDialog {...preset} onClose={onClose} onSaved={onSaved} />
    </QueryClientProvider>,
  );
  const dialog = within(screen.getByRole('dialog'));
  const button = (name: string) => dialog.getByRole<HTMLButtonElement>('button', { name });
  const tryToClose = () => {
    fireEvent.click(button(t.common.cancel));
    fireEvent.click(button(t.common.close));
    fireEvent.keyDown(document, { key: 'Escape' });
  };
  const save = () => fireEvent.click(button(t.common.save));
  return { dialog, button, tryToClose, save, onClose, onSaved, unmount };
}

it('nothing closes the dialog while its save is under way; a refusal frees it', async () => {
  let refuse: () => void = () => undefined;
  const refusal = new ApiError(409, { code: 'open_package' });
  saves(() => new Promise((_resolve, reject) => (refuse = () => reject(refusal))));
  const { dialog, button, tryToClose, save, onClose } = open();
  save();
  await vi.waitFor(() => expect(button(t.common.saving).disabled).toBe(true));
  tryToClose();
  expect(onClose).not.toHaveBeenCalled();
  refuse();
  expect(await dialog.findByRole('alert')).toBeTruthy();
  tryToClose();
  expect(onClose).toHaveBeenCalledTimes(3);
});

it('nothing is picked while a save is under way, nor on a window opened meanwhile', async () => {
  saves(never);
  const { dialog, button, save, unmount } = open();
  const length = () => screen.getByLabelText<HTMLSelectElement>(t.subscriptions.duration);
  expect(length().matches(':disabled')).toBe(false);
  save();
  await vi.waitFor(() => expect(button(t.common.saving).disabled).toBe(true));
  expect(length().matches(':disabled')).toBe(true);
  expect(dialog.getByLabelText(t.subscriptions.notes).matches(':disabled')).toBe(true);
  unmount();
  open();
  expect(length().matches(':disabled')).toBe(true);
});

it('the student stays the one whose package is on its way', async () => {
  saves(never);
  const { dialog, button, save } = open({});
  fireEvent.change(dialog.getByRole('searchbox'), { target: { value: student.name } });
  fireEvent.click(await dialog.findByRole('button', { name: new RegExp(student.name) }));
  expect(button(t.common.edit)).toBeTruthy();
  save();
  await vi.waitFor(() => expect(button(t.common.saving).disabled).toBe(true));
  expect(dialog.queryByRole('button', { name: t.common.edit })).toBeNull();
});

it('the answer frees the dialog, however long the money is read again', async () => {
  saves((body) => ({ ...WEEKLY, ...soldPackage(body, WEEKLY) }));
  const { save, onSaved } = open();
  vi.spyOn(client.now, 'invalidateQueries').mockImplementation(never);
  save();
  await vi.waitFor(() => expect(onSaved).toHaveBeenCalledOnce());
});

it('no line: the press fails at once and frees the dialog', async () => {
  saves(() => {
    throw new TypeError('offline');
  });
  const { dialog, button, save } = open();
  onlineManager.setOnline(false);
  save();
  expect(await dialog.findByRole('alert')).toBeTruthy();
  expect(button(t.common.cancel).disabled).toBe(false);
});

it('a new price is confirmed for the package it was quoted for only', async () => {
  let refuse: () => void = () => undefined;
  const quote = { ...WEEKLY.price_source, price: 155, afterDiscount: 155, total: 155 };
  const refusal = new ApiError(409, { code: 'price_changed', quote });
  saves(() => new Promise((_resolve, reject) => (refuse = () => reject(refusal))));
  const first = open();
  first.save();
  await vi.waitFor(() => expect(first.button(t.common.saving).disabled).toBe(true));
  first.unmount();
  const { dialog } = open({ student, initial: { ...INITIAL_PRICING, duration: 60 } });
  refuse();
  expect(await dialog.findByRole('alert')).toBeTruthy();
  expect(dialog.queryByText(t.priceVersions.priceChanged.title)).toBeNull();
});
