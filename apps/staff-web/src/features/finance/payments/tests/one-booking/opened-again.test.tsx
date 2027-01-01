import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import {
  MONEY_FORMS,
  moneyApp,
  moneyServer,
  settled,
} from '@/features/finance/payments/testing/money-forms';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
}));
vi.mock('@/features/people/students/profile/StudentProfilePage/StudentTabPanel', () => ({
  StudentTabPanel: () => null,
}));

describe.each(MONEY_FORMS)('$name', (form) => {
  let server = moneyServer(mockApi, form);
  beforeEach(() => {
    server = moneyServer(mockApi, form);
  });

  it('left during a save and opened again: it waits and is told the answer', async () => {
    const app = moneyApp(form);
    server.next('held');
    const first = await app.open();
    await app.press();
    await vi.waitFor(() => expect(server.held).toHaveLength(1));
    first.leave();
    await app.open();
    expect(app.waits()).toBe(true);
    server.held[0]?.answer();
    expect(await app.saved()).toBeTruthy();
    expect(server.sent()).toHaveLength(1);
  });

  it('left during a save whose answer is lost: opened by then, it says so and repeats the id', async () => {
    const app = moneyApp(form);
    server.next('held');
    const first = await app.open();
    await app.press();
    await vi.waitFor(() => expect(server.held).toHaveLength(1));
    first.leave();
    await app.open();
    server.held[0]?.lose();
    await app.failed();
    server.next('answered');
    await app.press();
    expect(await app.saved()).toBeTruthy();
    expect(server.booked()).toHaveLength(1);
  });

  it('closed after a lost answer and opened again on the old sum: one booking, which it names', async () => {
    const app = moneyApp(form);
    server.next('lost');
    const first = await app.open();
    await app.press();
    await app.failed();
    app.cancel();
    await settled();
    first.leave();
    await app.open();
    server.next('answered');
    await app.press();
    expect(await app.found()).toBeTruthy();
    expect(server.sent()).toHaveLength(2);
    expect(server.booked()).toHaveLength(1);
  });
});
