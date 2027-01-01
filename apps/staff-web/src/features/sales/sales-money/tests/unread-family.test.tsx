import { beforeEach, expect, it, vi } from 'vitest';
import { ApiError } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import {
  backToTheApp,
  openChat,
  openForm,
} from '@/features/sales/sales-money/testing/sales-chat.render';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';

// The server refuses a second package like the first, so a package needs no current list.
const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

beforeEach(() => mockApi.reset());

it.each([MONEY_FORMS.package, MONEY_FORMS.renewal])(
  'the family can not be read again: $what is still saved',
  async (form) => {
    const client = appClient();
    const server = salesMoneyServer(form.family);
    mockApi.onRead(server.read);
    mockApi.onWrite(server.write);
    await openChat(client);
    const entry = openForm(form);
    mockApi.onRead(() => {
      throw new ApiError(500);
    });
    await backToTheApp(client);
    expect(entry.stands()).toBe(true);
    await entry.pay();
    expect([entry.booked(), server.booked()]).toEqual([true, form.once]);
  },
);
