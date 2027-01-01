import { screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import {
  MONEY_FORMS,
  moneyApp,
  moneyServer,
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

  it('the server refuses the save: the entry stays and the next press repeats its id', async () => {
    const app = moneyApp(form);
    await app.open();
    app.write(ENTRY);
    server.next('refused');
    await app.press();
    await app.failed();
    expect(app.entry().value).toBe(ENTRY);
    server.next('answered');
    await app.press();
    expect(await app.saved()).toBeTruthy();
    expect(server.sent()).toHaveLength(2);
    expect(new Set(server.sent()).size).toBe(1);
  });

  it('the answer is lost: the next press repeats the id, one booking', async () => {
    const app = moneyApp(form);
    await app.open();
    app.write(ENTRY);
    server.next('lost');
    await app.press();
    await app.failed();
    expect(app.entry().value).toBe(ENTRY);
    server.next('answered');
    await app.press();
    expect(await app.saved()).toBeTruthy();
    expect(server.sent()).toHaveLength(2);
    expect(server.booked()).toHaveLength(1);
  });

  it('pressed again as soon as the button is on after the answer: one booking', async () => {
    const app = moneyApp(form);
    await app.open();
    server.next('held');
    const stop = app.pressWheneverOn();
    await vi.waitFor(() => expect(server.held).not.toEqual([]));
    await vi.waitFor(() => expect(app.waits()).toBe(true));
    server.held[0]?.answer();
    await vi.waitFor(() => expect(screen.getByText(form.saved)).toBeTruthy());
    stop();
    expect(server.sent()).toHaveLength(1);
    expect(server.booked()).toHaveLength(1);
  });

  it('two quick presses are one request', async () => {
    const app = moneyApp(form);
    await app.open();
    server.next('held');
    await app.press(2);
    await vi.waitFor(() => expect(server.held).not.toEqual([]));
    expect(server.sent()).toHaveLength(1);
    server.held.forEach(({ answer }) => answer());
    expect(await app.saved()).toBeTruthy();
    expect(server.booked()).toHaveLength(1);
  });
});
