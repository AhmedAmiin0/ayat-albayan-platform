import type { QueryClient } from '@tanstack/react-query';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { z } from 'zod';
import { t } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { appClient } from '@/features/finance/subscriptions/payments-fixture';
import { MONEY_FORMS } from '@/features/sales/sales-money/testing/money-forms';
import { openChat, openForm } from '@/features/sales/sales-money/testing/sales-chat.render';
import { salesMoneyServer } from '@/features/sales/sales-money/testing/sales-money-server';
import { pressedWheneverOn } from '@/test/pressed-whenever-on';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));

const sent = z.looseObject({ clientRequestId: z.uuid() });

describe.each(Object.values(MONEY_FORMS))('$what: pressed again just after the answer', (form) => {
  const { family, path, once } = form;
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

  it('as soon as the button is on: one booking', async () => {
    server.answers.next('held');
    await openChat(client);
    const entry = openForm(form);
    const button = entry.button();
    const stop = pressedWheneverOn(button);
    await vi.waitFor(() => expect(button.textContent).toBe(t.salesMoney.saving));
    server.answers.answer();
    await vi.waitFor(() => expect(entry.booked()).toBe(true));
    stop();
    expect([ids().length, server.booked()]).toEqual([1, once]);
  });
});
