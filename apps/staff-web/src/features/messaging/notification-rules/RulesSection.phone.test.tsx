import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { findRow, renderRules, savedRow } from './testing/rules-test-kit';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
const granted = vi.hoisted(() => ({ manage: true }));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/messaging/inbox/testing/test-utils')).MockLink,
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({
    permissions: granted.manage ? ['notifications.manage'] : [],
    can: () => true,
  }),
}));

const r = t.notificationRules;
const c = t.notificationCatalogue;
const name = c.entries.lesson_reminder.name;

/** Taps the reminder's row button; answers its sheet. */
async function openSheet(): Promise<HTMLElement> {
  const row = await findRow('lesson_reminder');
  fireEvent.click(
    within(row).getByRole('button', { name: new RegExp(r.phoneOpen.replace('{name}', name)) }),
  );
  return screen.getByRole('dialog', { name });
}

beforeEach(() => {
  vi.stubGlobal(
    'matchMedia',
    vi.fn(() => ({ matches: true, addEventListener: vi.fn(), removeEventListener: vi.fn() })),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  apiFetch.mockReset();
  apiSend.mockReset();
  granted.manage = true;
});

describe('«الإشعارات» below 640px', () => {
  it('two columns (الإشعار | التشغيل), the state and reason under the name, no editor in the row', async () => {
    renderRules({ read: apiFetch });
    const row = await findRow('lesson_reminder');
    const heads = within(screen.getByRole('table'))
      .getAllByRole('columnheader')
      .map((h) => h.textContent);
    expect(heads).toEqual([r.columns.name, r.columns.switch]);
    expect(row.textContent).toContain(`${c.states.off} · ${r.shortBlockers.messaging_off}`);
    expect(row.textContent).not.toContain(c.blockers.messaging_off);
    expect(within(row).queryByRole('spinbutton')).toBeNull();
    expect(within(row).queryByRole('switch')).toBeNull();
  });

  it('a tap opens the bottom sheet with the editor; «حفظ» sends the change and closes it', async () => {
    renderRules({ read: apiFetch });
    const row = await findRow('lesson_reminder');
    fireEvent.click(
      within(row).getByRole('button', { name: new RegExp(r.phoneOpen.replace('{name}', name)) }),
    );
    const sheet = screen.getByRole('dialog', { name });
    expect(
      within(sheet).getByRole('switch', { name: r.switchName.replace('{name}', name) }),
    ).toBeTruthy();
    fireEvent.change(within(sheet).getByLabelText(r.timing.minutesLabel), {
      target: { value: '30' },
    });
    apiSend.mockResolvedValue(savedRow('lesson_reminder'));
    fireEvent.click(within(sheet).getByRole('button', { name: t.common.save }));
    await waitFor(() =>
      expect(apiSend).toHaveBeenCalledWith('PATCH', '/admin/notifications/lesson_reminder', {
        timing: { minutes_before: 30 },
      }),
    );
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('closing a dirty sheet asks «تجاهل التغييرات؟»: keep stays, discard closes and drops the edit', async () => {
    renderRules({ read: apiFetch });
    const sheet = await openSheet();
    fireEvent.change(within(sheet).getByLabelText(r.timing.minutesLabel), {
      target: { value: '30' },
    });
    fireEvent.click(within(sheet).getByRole('button', { name: t.common.cancel }));
    fireEvent.click(screen.getByRole('button', { name: r.discard.keep }));
    expect(screen.queryByRole('dialog', { name: r.discard.title })).toBeNull();
    expect(within(sheet).getByLabelText<HTMLInputElement>(r.timing.minutesLabel).value).toBe('30');
    fireEvent.click(within(sheet).getByRole('button', { name: t.common.cancel }));
    expect(screen.getByRole('dialog', { name: r.discard.title })).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: r.discard.yes }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    const again = await openSheet();
    expect(within(again).getByLabelText<HTMLInputElement>(r.timing.minutesLabel).value).toBe('60');
    expect(apiSend).not.toHaveBeenCalled();
  });

  it('closing an untouched sheet does not ask', async () => {
    renderRules({ read: apiFetch });
    fireEvent.click(within(await openSheet()).getByRole('button', { name: t.common.cancel }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
  });

  it('without notifications.manage the sheet opens read-only', async () => {
    granted.manage = false;
    renderRules({ read: apiFetch });
    const row = await findRow('lesson_reminder');
    fireEvent.click(
      within(row).getByRole('button', { name: new RegExp(r.phoneView.replace('{name}', name)) }),
    );
    const sheet = screen.getByRole('dialog', { name });
    expect(within(sheet).queryByRole('spinbutton')).toBeNull();
    expect(within(sheet).queryByRole('switch')).toBeNull();
    expect(within(sheet).queryByRole('button', { name: t.common.save })).toBeNull();
    expect(within(sheet).getByText(r.timing.minutesText.replace('{n}', '60'))).toBeTruthy();
  });
});
