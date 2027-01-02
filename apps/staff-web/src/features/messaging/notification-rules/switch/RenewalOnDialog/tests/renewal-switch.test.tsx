import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';
import { savedRow } from '@/features/messaging/notification-rules/rules-test-kit';
import { previewOf } from './preview.fixture';
import {
  expectYes,
  KEY,
  PREVIEW,
  pressSwitch,
  sayStopped,
  titled,
  turnOn,
  yesOf,
} from './renewal-switch.testing';

const read = vi.hoisted(() => vi.fn());
const write = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => read(path)));
mockApi.onWrite(bySend((...args: unknown[]) => write(...args)));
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
const r = t.notificationRules;
const answering = (preview: unknown) => async () => preview;

afterEach(() => {
  read.mockReset();
  write.mockReset();
});

describe('the switch of the package renewal: the list first, then the yes', () => {
  it('ON says what it starts and shows the finished packages, not the ordinary question', async () => {
    const dialog = await turnOn(read, answering(previewOf()));
    expect(dialog.getByText(P.intro)).toBeTruthy();
    expect(dialog.queryByText(r.familyOn.guardianAll)).toBeNull();
    expect(await dialog.findByRole('heading', { name: 'ليان التجريبية' })).toBeTruthy();
    expect(document.activeElement?.textContent).toBe(t.common.cancel);
    expect(write).not.toHaveBeenCalled();
  });

  it('OFF asks the ordinary question and reads no list', async () => {
    await pressSwitch({ read, enabled: true, preview: answering(previewOf()) });
    expect(screen.getByRole('dialog', { name: titled(r.familyOff.title) })).toBeTruthy();
    expect(read).not.toHaveBeenCalledWith(PREVIEW);
  });

  it('the reminder of today is stopped first: the yes rests until the admin says so', async () => {
    const dialog = await turnOn(read, answering(previewOf()));
    await dialog.findByRole('heading', { name: 'ليان التجريبية' });
    expectYes(dialog, 'resting');
    const warning = dialog.getByText(P.oldReminder);
    const described = document.getElementById(yesOf(dialog).getAttribute('aria-describedby') ?? '');
    expect(described?.contains(warning)).toBe(true);
    sayStopped(dialog);
    expectYes(dialog, 'ready');
    expect(yesOf(dialog).getAttribute('aria-describedby')).toBeNull();
    sayStopped(dialog);
    expectYes(dialog, 'resting');
  });

  it('cancel closes the list and saves nothing', async () => {
    const dialog = await turnOn(read, answering(previewOf()));
    sayStopped(dialog);
    await waitFor(() => expectYes(dialog, 'ready'));
    fireEvent.click(dialog.getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(write).not.toHaveBeenCalled();
  });

  it('the yes sends the ordinary PATCH, and the dialog closes once it is saved', async () => {
    write.mockResolvedValue(savedRow(KEY));
    const dialog = await turnOn(read, answering(previewOf()));
    sayStopped(dialog);
    await waitFor(() => expectYes(dialog, 'ready'));
    fireEvent.click(yesOf(dialog));
    await waitFor(() =>
      expect(write).toHaveBeenCalledWith('PATCH', `/admin/notifications/${KEY}`, { enabled: true }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('a refused save stays in the dialog, in words', async () => {
    write.mockRejectedValue(new ApiError(403));
    const dialog = await turnOn(read, answering(previewOf()));
    sayStopped(dialog);
    await waitFor(() => expectYes(dialog, 'ready'));
    fireEvent.click(yesOf(dialog));
    expect(await dialog.findByText(r.errors.forbidden)).toBeTruthy();
  });
});
