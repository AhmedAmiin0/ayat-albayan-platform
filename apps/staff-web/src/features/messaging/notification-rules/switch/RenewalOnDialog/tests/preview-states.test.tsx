import { renewalProblemSchema } from '@ab/shared';
import { fireEvent } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { previewOf, previewRow } from './preview.fixture';
import { expectYes, turnOn, yesOf } from './renewal-switch.testing';

const read = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => read(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: ['notifications.manage'], can: () => true }),
}));

const P = t.paymentLinks.auto.preview;
const answering = (preview: unknown) => async () => preview;

afterEach(() => {
  read.mockReset();
});

describe('the list of finished packages before the yes', () => {
  it.each(renewalProblemSchema.options)('«%s» stands on top and holds the yes', async (problem) => {
    const dialog = await turnOn(read, answering(previewOf({ problems: [problem] })));
    const alert = await dialog.findByRole('alert');
    expect(alert.textContent).toContain(P.problems[problem]);
    expect(dialog.getByRole('heading', { name: 'ليان التجريبية' })).toBeTruthy();
    expectYes(dialog, 'resting');
    expect(yesOf(dialog).getAttribute('aria-describedby')).toBe(alert.parentElement?.id);
  });

  it('while the list is read the yes waits for it', async () => {
    const dialog = await turnOn(read, () => new Promise(() => undefined));
    expect(dialog.getByRole('status').textContent).toBe(t.common.loading);
    expectYes(dialog, 'resting');
  });

  it('a build without the payments (404) says so and offers no second try', async () => {
    const dialog = await turnOn(read, () => Promise.reject(new ApiError(404)));
    expect((await dialog.findByRole('alert')).textContent).toBe(P.problems.payments_off);
    expect(dialog.queryByRole('button', { name: t.common.retry })).toBeNull();
    expectYes(dialog, 'resting');
  });

  it('a list that cannot be read is asked again', async () => {
    const answers = vi
      .fn<() => Promise<unknown>>()
      .mockRejectedValueOnce(new ApiError(500))
      .mockResolvedValue(previewOf());
    const dialog = await turnOn(read, answers);
    fireEvent.click(await dialog.findByRole('button', { name: t.common.retry }));
    expect(await dialog.findByRole('heading', { name: 'ليان التجريبية' })).toBeTruthy();
    expectYes(dialog, 'ready');
  });

  it('nothing finished lately: it says so, and the switch may still go on', async () => {
    const dialog = await turnOn(read, answering(previewOf({ rows: [] })));
    expect(await dialog.findByText(P.empty)).toBeTruthy();
    expectYes(dialog, 'ready');
  });

  it('the packages keep the order of the answer', async () => {
    const rows = ['سلمى', 'ليان', 'هند'].map((child, i) =>
      previewRow({ subscription_id: `p${i}`, student: { id: `s${i}`, name: child } }),
    );
    const dialog = await turnOn(read, answering(previewOf({ rows })));
    await dialog.findByText('سلمى');
    const names = dialog.getAllByRole('heading', { level: 3 }).map((h) => h.textContent);
    expect(names).toEqual(['سلمى', 'ليان', 'هند']);
  });
});
