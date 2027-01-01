import type { QueryClient } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { ApiError, t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import {
  backToTheApp,
  openChat,
  openForm,
  settled,
} from '@/features/sales/sales-money/testing/sales-chat.render';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const sent = z.looseObject({ clientRequestId: z.uuid() });

const [NAMED_START = ''] = t.payments.bookedEarlier.split('{amount}');
const NAMED = new RegExp(NAMED_START);

describe.each(Object.values(MONEY_FORMS))('$what is booked once', (form) => {
  const { family, path, once, title, again } = form;
  let server = salesMoneyServer(family);
  let client: QueryClient = appClient();
  const ids = () =>
    mockApi
      .writes()
      .filter((write) => write.path === path)
      .map(({ body }) => sent.parse(body).clientRequestId);

  beforeEach(() => {
    server = salesMoneyServer(family);
    client = appClient();
    mockApi.reset();
    mockApi.onRead(server.read);
    mockApi.onWrite(server.write);
  });

  it('the family can not be read for a while: the entry stays, and is saved', async () => {
    client.setQueryDefaults([], { retry: false });
    await openChat(client);
    const entry = openForm(form);
    mockApi.onRead(() => {
      throw new ApiError(500);
    });
    await backToTheApp(client);
    expect(screen.getByRole('dialog', { name: title })).toBeTruthy();
    mockApi.onRead(server.read);
    await backToTheApp(client);
    await entry.pay();
    expect(entry.booked()).toBe(true);
    expect(server.booked()).toEqual(once);
  });

  it('refused, the entry stays and the next press repeats the id', async () => {
    server.answers.next('refused');
    await openChat(client);
    const entry = openForm(form);
    await entry.pay();
    expect(entry.dialog.getByRole('alert').textContent).toBe(t.salesMoney.error.generic);
    expect(entry.stands()).toBe(true);
    server.answers.next('answered');
    await entry.pay();
    expect(new Set(ids()).size).toBe(1);
    expect([ids().length, entry.booked(), server.booked()]).toEqual([2, true, once]);
  });

  it('the answer is lost: the next press repeats the id', async () => {
    server.answers.next('lost');
    await openChat(client);
    const entry = openForm(form);
    await entry.pay();
    expect(entry.stands()).toBe(true);
    server.answers.next('answered');
    await entry.pay();
    expect([ids().length, entry.booked(), server.booked()]).toEqual([2, true, once]);
  });

  it('left during the save and opened again: it waits, and is told the answer', async () => {
    server.answers.next('held');
    const first = await openChat(client);
    await openForm(form).pay();
    first.unmount();
    await openChat(client);
    const entry = openForm(form);
    expect(entry.button().disabled).toBe(true);
    expect(entry.button().textContent).toBe(t.salesMoney.saving);
    server.answers.answer();
    await settled();
    expect([ids().length, entry.booked(), server.booked()]).toEqual([1, true, once]);
  });

  it('left after a lost answer and opened again on the old sum: the same id', async () => {
    server.answers.next('lost');
    const first = await openChat(client);
    mockApi.onRead(() => {
      throw new ApiError(500);
    });
    await openForm(form).pay();
    first.unmount();
    server.answers.next('answered');
    await openChat(client);
    const entry = openForm(form);
    await entry.pay();
    expect([ids().length, entry.booked(), server.booked()]).toEqual([2, again, once]);
    expect(entry.dialog.queryAllByText(NAMED)).toHaveLength(again ? 0 : 1);
  });

  it('two quick presses are one request', async () => {
    server.answers.next('held');
    await openChat(client);
    const entry = openForm(form);
    const pressed = entry.button();
    fireEvent.click(pressed);
    fireEvent.click(pressed);
    await settled();
    expect(ids()).toHaveLength(1);
    server.answers.answer();
    await settled();
    expect([entry.booked(), server.booked()]).toEqual([true, once]);
  });

  it.each(['held', 'lost'] as const)(
    'back from the background after a save that is %s: the same booking',
    async (fate) => {
      server.answers.next(fate);
      await openChat(client);
      const entry = openForm(form);
      await entry.pay();
      await backToTheApp(client);
      expect(screen.getByRole('dialog', { name: title })).toBeTruthy();
      server.answers.lose();
      await settled();
      server.answers.next('answered');
      await entry.pay();
      expect([ids().length, entry.booked(), server.booked()]).toEqual([2, true, once]);
    },
  );
});
