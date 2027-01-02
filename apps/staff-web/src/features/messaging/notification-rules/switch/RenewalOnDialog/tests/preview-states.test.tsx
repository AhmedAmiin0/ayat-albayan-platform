import { renewalProblemSchema } from '@ab/shared';
import { fireEvent, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { byPath, mockCall } from '@ab/testing/mock-call';
import { previewOf } from './preview.fixture';
import { problemWords } from '@/features/messaging/notification-rules/switch/RenewalOnDialog/renewal-on-dialog.helpers';
import { expectYes, sayStopped, turnOn, yesOf } from './renewal-switch.testing';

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
    sayStopped(dialog);
    const alert = await dialog.findByRole('alert');
    const [words = ''] = problemWords({ data: previewOf({ problems: [problem] }), error: null });
    expect(alert.textContent).toBe(`${P.heldNow}${words}`);
    expect(dialog.getByRole('heading', { name: 'ليان التجريبية' })).toBeTruthy();
    expectYes(dialog, 'resting');
    expect(yesOf(dialog).getAttribute('aria-describedby')).toBe(alert.parentElement?.id);
  });

  it('a template is called by its own name, and the one to leave alone is named too', () => {
    const problems = ['link_template', 'finished_template'] as const;
    const said = problemWords({ data: previewOf({ problems: [...problems] }), error: null });
    const names = t.templates.names;
    expect(said[0]).toContain(`«${names.academy_package_renewal_link_v1}»`);
    expect(said[1]).toContain(`«${names.package_finished}»`);
    for (const line of said) expect(line).toContain(`«${names.renewal_due}»`);
    expect(said.join()).not.toMatch(/[{}]/);
  });

  it('while the list is read the yes waits for it', async () => {
    const dialog = await turnOn(read, () => new Promise(() => undefined));
    sayStopped(dialog);
    expect(dialog.getByRole('status').textContent).toBe(t.common.loading);
    expectYes(dialog, 'resting');
  });

  it('a build without the payments (404) says so and offers no second try', async () => {
    const dialog = await turnOn(read, () => Promise.reject(new ApiError(404)));
    const { payments_off } = P.problems;
    expect((await dialog.findByRole('alert')).textContent).toBe(`${P.heldNow}${payments_off}`);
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
    sayStopped(dialog);
    expectYes(dialog, 'ready');
  });

  it('nothing finished lately: it says so, and the switch may still go on', async () => {
    const dialog = await turnOn(read, answering(previewOf({ rows: [] })));
    expect(await dialog.findByText(P.empty)).toBeTruthy();
    sayStopped(dialog);
    expectYes(dialog, 'ready');
  });

  it('the alert that carries the doubtful cases is off: said here, and it holds nothing', async () => {
    const dialog = await turnOn(read, answering(previewOf()), 'payment_due');
    const { name } = t.notificationCatalogue.entries.payment_due;
    expect(await dialog.findByText(P.bellOff.replace('{name}', name))).toBeTruthy();
    sayStopped(dialog);
    await waitFor(() => expectYes(dialog, 'ready'));
  });
});
