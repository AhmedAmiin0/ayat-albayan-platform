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

const ENTRY = 'دُفع في المكتب';

describe.each(MONEY_FORMS)('$name', (form) => {
  let server = moneyServer(mockApi, form);
  beforeEach(() => {
    server = moneyServer(mockApi, form);
  });

  it('the reads behind it fail while it is open: the entry stays and is booked', async () => {
    const app = moneyApp(form);
    await app.open();
    app.write(ENTRY);
    server.line.up = false;
    await app.readAgain();
    await settled();
    expect(app.entry().value).toBe(ENTRY);
    server.line.up = true;
    await app.press();
    expect(await app.saved()).toBeTruthy();
    expect(server.booked()).toHaveLength(1);
  });

  it('back from the background after a lost answer: read again, the same id, one booking', async () => {
    const app = moneyApp(form);
    await app.open();
    app.write(ENTRY);
    server.next('lost');
    await app.press();
    await app.failed();
    await settled();
    mockApi.clear('read');
    await app.comeBack();
    expect(mockApi.reads()).not.toEqual([]);
    expect(app.entry().value).toBe(ENTRY);
    server.next('answered');
    await app.press();
    expect(await app.saved()).toBeTruthy();
    expect(server.sent()).toHaveLength(2);
    expect(server.booked()).toHaveLength(1);
  });

  it('back from the background during a save: it still waits, one booking', async () => {
    const app = moneyApp(form);
    await app.open();
    server.next('held');
    await app.press();
    await vi.waitFor(() => expect(server.held).toHaveLength(1));
    mockApi.clear('read');
    await app.comeBack();
    expect(mockApi.reads()).not.toEqual([]);
    expect(app.waits()).toBe(true);
    server.held[0]?.answer();
    expect(await app.saved()).toBeTruthy();
    expect(server.sent()).toHaveLength(1);
  });
});
