import { onlineManager, type QueryClient } from '@tanstack/react-query';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import type { SalesFamilyStudent } from '@ab/shared';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { student } from '@/features/sales/sales-money/sales-money-fixture';
import { openSale } from '@/features/sales/sales-money/subscribe/testing/open-sale';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import { settled } from '@/features/sales/sales-money/testing/sales-chat.render';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const DUE = { status: 'expired', renew_due: true } as const;
const SOHAILA = student(DUE);
const SISTER = student({ ...DUE, id: '0b6a7c1e-2222-4a8e-9b00-000000000009', name: 'مريم' });
const never = () => new Promise<never>(() => undefined);

describe('a package is sold once, and to its own child', () => {
  let server = salesMoneyServer([]);
  let client: QueryClient = appClient();
  const serve = (...family: SalesFamilyStudent[]) => {
    server = salesMoneyServer(family);
    client = appClient();
    mockApi.reset();
    mockApi.onRead(server.read);
    mockApi.onWrite(server.write);
  };
  beforeEach(() => serve(student()));
  afterEach(() => onlineManager.setOnline(true));

  it('after a lost answer the sister gets a package of her own', async () => {
    serve(SOHAILA, SISTER);
    server.answers.next('lost');
    const { pick, pay, booked } = await openSale(client, MONEY_FORMS.renewal);
    pick(SOHAILA);
    await pay();
    server.answers.next('answered');
    pick(SISTER);
    await pay();
    expect(booked()).toBe(true);
    expect(server.booked()).toEqual(['سهيلة: 45', 'مريم: 45']);
  });

  it('a child whose renewal is booked by the lost try stays the one picked', async () => {
    serve(SOHAILA, SISTER);
    server.answers.next('lost');
    const { child, pick, pay, booked } = await openSale(client, MONEY_FORMS.renewal);
    pick(SOHAILA);
    await pay();
    expect(child().selectedOptions[0]?.value).toBe(SOHAILA.id);
    server.answers.next('answered');
    await pay();
    expect(booked()).toBe(true);
    expect(server.booked()).toEqual(['سهيلة: 45']);
  });

  it('nothing can be picked, cancelled or closed while it saves', async () => {
    serve(SOHAILA, SISTER);
    server.answers.next('held');
    const { dialog, child, pick, pay, booked } = await openSale(client, MONEY_FORMS.renewal);
    pick(SOHAILA);
    await pay();
    expect(child().closest('fieldset')?.disabled).toBe(true);
    const cancel = dialog.getByRole<HTMLButtonElement>('button', { name: t.common.cancel });
    expect(cancel.disabled).toBe(true);
    fireEvent.click(dialog.getByRole('button', { name: t.common.close }));
    expect(screen.queryByRole('dialog', { name: t.students.renew })).toBeTruthy();
    server.answers.answer();
    await settled();
    expect(booked()).toBe(true);
  });

  it('offline it fails at once and can be closed', async () => {
    server.answers.next('lost');
    const { dialog, pay } = await openSale(client, MONEY_FORMS.package);
    onlineManager.setOnline(false);
    await pay();
    expect(dialog.getByRole('alert').textContent).toBe(t.subscriptions.mobile.offline);
    fireEvent.click(dialog.getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('the answer moves on to the transfer though the family is still being read again', async () => {
    const { pay, booked } = await openSale(client, MONEY_FORMS.package);
    mockApi.onRead(never);
    await pay();
    expect(booked()).toBe(true);
  });
});
