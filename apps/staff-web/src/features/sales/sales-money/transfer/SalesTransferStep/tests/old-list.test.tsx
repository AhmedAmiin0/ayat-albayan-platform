import { fireEvent, screen } from '@testing-library/react';
import type { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { OPEN_SUB, student } from '@/features/sales/sales-money/sales-money-fixture';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import {
  openChat,
  openForm,
  OTHER_CHAT,
  settled,
} from '@/features/sales/sales-money/testing/sales-chat.render';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';
import { wire } from '@/test/wire';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

let server = salesMoneyServer([]);
let client: QueryClient = appClient();
beforeEach(() => {
  mockApi.reset();
  server = salesMoneyServer([student({ open: [OPEN_SUB] })]);
  client = appClient();
  mockApi.onRead(server.read);
  mockApi.onWrite(server.write);
});

const booked = (...amounts: number[]) => amounts.map((amount) => `${OPEN_SUB.id}: ${amount}`);

function openTransfer() {
  const form = openForm(MONEY_FORMS.transfer);
  const amount = () =>
    form.dialog.getByRole<HTMLInputElement>('textbox', { name: t.salesMoney.amount });
  return {
    ...form,
    offered: () => amount().value,
    payOf: async (value: string) => {
      fireEvent.change(amount(), { target: { value } });
      await form.pay();
    },
  };
}

async function closeStep() {
  fireEvent.click(screen.getAllByRole('button', { name: t.common.close }).at(-1) ?? document.body);
  await settled();
}

/** The family is read again from now on, and answers only when told to. */
function slowReads() {
  const gate = wire<undefined>();
  mockApi.onRead((seen) => gate.promise.then(() => server.read(seen)));
  return async () => {
    gate.resolve(undefined);
    await settled();
  };
}

describe('a transfer on a list from before the last booking', () => {
  it('waits for the list that counts the first instalment, then books the second', async () => {
    await openChat(client);
    const listed = slowReads();
    await openTransfer().payOf('80');
    await closeStep();
    const second = openTransfer();
    expect(second.button().disabled).toBe(true);
    await second.payOf('80');
    fireEvent.submit(second.button().form ?? document.body);
    await settled();
    expect(server.booked()).toEqual(booked(80));
    await listed();
    expect(second.button().disabled).toBe(false);
    await second.pay();
    expect([second.booked(), server.booked()]).toEqual([true, booked(80, 80)]);
  });

  it('from the other chat of the family: the lost one is counted before another is sent', async () => {
    (await openChat(client, OTHER_CHAT)).unmount();
    const chat = await openChat(client);
    await openTransfer().payOf('80');
    await closeStep();
    server.answers.next('lost');
    await openTransfer().payOf('80');
    chat.unmount();
    const listed = slowReads();
    await openChat(client, OTHER_CHAT);
    server.answers.next('answered');
    const again = openTransfer();
    expect(again.button().disabled).toBe(true);
    await listed();
    expect(again.offered()).toBe('130');
    expect(server.booked()).toEqual(booked(80, 80));
  });
});

describe('a family that cannot be read again', () => {
  const lostOnFailingReads = async () => {
    await openChat(client);
    mockApi.onRead(() => Promise.reject(new TypeError('network')));
    return openTransfer();
  };

  it('a transfer without an answer still goes out again, and is booked once', async () => {
    const form = await lostOnFailingReads();
    server.answers.next('lost');
    await form.payOf('80');
    server.answers.next('answered');
    await form.pay();
    expect([form.booked(), server.booked()]).toEqual([true, booked(80)]);
  });

  it('a new one waits: the form says why, and reads the family again', async () => {
    const chat = await openChat(client);
    await openTransfer().payOf('80');
    chat.unmount();
    client.setQueryDefaults([], { retry: false });
    mockApi.onRead(() => Promise.reject(new TypeError('network')));
    await client.invalidateQueries();
    await openChat(client);
    const { dialog, offered, stands } = openTransfer();
    expect(stands()).toBe(false);
    expect(dialog.getByRole('alert').textContent).toBe(t.common.loadFailed);
    mockApi.onRead(server.read);
    fireEvent.click(dialog.getByRole('button', { name: t.common.retry }));
    await settled();
    expect([stands(), offered()]).toEqual([true, '210']);
    expect(dialog.queryByRole('alert')).toBeNull();
  });
});
