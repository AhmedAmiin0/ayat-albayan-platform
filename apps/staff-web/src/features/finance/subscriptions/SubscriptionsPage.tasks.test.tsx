import { fireEvent, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { WEEKLY } from './money-fixture';
import { renderPage as renderHarness } from './SubscriptionsPage.testing';
import { TASK } from './tasks-fixture';
import { mockCall } from '@ab/testing/mock-call';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
const renderPage = () => renderHarness(mockApi);

describe('SubscriptionsPage (R-SUB-01/02)', () => {
  beforeEach(() => {
    mockApi.reset('read');
    mockApi.reset('write');
  });

  it('a task is marked done', async () => {
    renderPage();
    mockApi.onWrite(() => ({ ...TASK, done_at: '2026-10-03T09:00:00Z' }));
    fireEvent.click(await screen.findByRole('button', { name: t.dashboard.taskDone }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/admin-tasks/k1/done',
        body: undefined,
      }),
    );
  });

  it('new package: pick the student, the API quote is shown, saved with calculator inputs only', async () => {
    renderPage();
    mockApi.onWrite(async ({ method: _m, path }) =>
      path === '/subscriptions/quote' ? WEEKLY.price_source : WEEKLY,
    );
    fireEvent.click(await screen.findByRole('button', { name: t.subscriptions.new }));
    const dialog = await screen.findByRole('dialog', { name: t.subscriptions.new });
    fireEvent.change(within(dialog).getByRole('searchbox'), { target: { value: 'سهي' } });
    fireEvent.click(await within(dialog).findByRole('button', { name: /سهيلة/ }));
    expect(await within(dialog).findByText('145')).toBeTruthy();
    expect(mockApi.writes()).toContainEqual({
      method: 'POST',
      path: '/subscriptions/quote',
      body: {
        studentId: 'stu-1',
        pricing: { tier: 'standard', duration: 45, discount: 0 },
      },
    });
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.save }));
    await vi.waitFor(() =>
      expect(mockApi.writes()).toContainEqual({
        method: 'POST',
        path: '/subscriptions',
        body: expect.objectContaining({ studentId: 'stu-1', notes: null }),
      }),
    );
    const body = mockApi
      .writes()
      .map((r): [string, string, unknown] => [r.method, r.path, r.body])
      .find((c) => c[1] === '/subscriptions')?.[2] as Record<string, unknown>;
    expect(body).not.toHaveProperty('price');
  });
});
