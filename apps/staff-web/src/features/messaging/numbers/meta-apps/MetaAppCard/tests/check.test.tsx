import { setViewerPersonTz } from '@ab/client-core';
import { dateText } from '@ab/time';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { locale, t } from '@ab/web-kit';
import {
  findAppCard,
  renderAppsTab,
} from '@/features/messaging/numbers/meta-apps/testing/meta-apps-test-kit';
import { metaAppCheck } from '@/features/messaging/numbers/meta-apps/testing/meta-apps.fixture';
import { byPath, bySend, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const apiSend = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
mockApi.onWrite(bySend((...args: unknown[]) => apiSend(...args)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/auth/use-permissions', () => ({
  usePermissions: () => ({ permissions: [], can: () => true }),
}));

const m = t.metaApps;

afterEach(() => {
  apiFetch.mockReset();
  apiSend.mockReset();
});

const c = m.check;
const TOKEN = { valid: true, type: 'SYSTEM_USER', scopes: ['whatsapp_business_messaging'] };

async function runCheck(answer: ReturnType<typeof metaAppCheck>) {
  renderAppsTab(apiFetch);
  const card = await findAppCard('Academy app');
  apiSend.mockResolvedValue(answer);
  fireEvent.click(within(card).getByRole('button', { name: m.actions.check }));
  return within(card).findByRole('region', { name: c.title });
}

describe('«فحص» an app', () => {
  it('a token that never expires reads «لا تنتهي», with its type, scopes and each number', async () => {
    const result = await runCheck(metaAppCheck({ token: { ...TOKEN, expires_at: null } }));
    expect(apiSend).toHaveBeenCalledWith('POST', expect.stringMatching(/\/check$/));
    expect(within(result).getByText(c.never)).toBeTruthy();
    expect(within(result).getByText(c.valid)).toBeTruthy();
    expect(within(result).getByText('SYSTEM_USER')).toBeTruthy();
    expect(within(result).getByText('whatsapp_business_messaging')).toBeTruthy();
    const [ok, down] = within(result).getAllByRole('listitem');
    expect(ok?.hasAttribute('aria-label')).toBe(false);
    expect(ok?.textContent).toContain('Notifications line');
    expect(within(ok ?? result).getByText(c.numberOk)).toBeTruthy();
    expect(down?.textContent).toContain('Spare line');
    expect(within(down ?? result).getByText(c.numberDown)).toBeTruthy();
  });

  it('an expiring token reads its date in the viewer’s zone', async () => {
    setViewerPersonTz('Asia/Riyadh');
    const at = '2027-01-31T22:30:00.000Z';
    const result = await runCheck(metaAppCheck({ token: { ...TOKEN, expires_at: at } }));
    const day = dateText(new Date(at), { tz: 'Asia/Riyadh', locale }, { dateStyle: 'medium' });
    const utcDay = dateText(new Date(at), { tz: 'UTC', locale }, { dateStyle: 'medium' });
    expect(day).not.toBe(utcDay);
    expect(within(result).getByText(c.expires.replace('{date}', day))).toBeTruthy();
    expect(within(result).queryByText(c.never)).toBeNull();
    setViewerPersonTz(null);
  });

  it('no token or no answer says so, and so does an app with no linked number', async () => {
    const result = await runCheck(metaAppCheck({ token: null, numbers: [] }));
    expect(within(result).getByText(c.noToken)).toBeTruthy();
    expect(within(result).getByText(c.noNumbers)).toBeTruthy();
  });

  it('a failed check says the check failed, not a save', async () => {
    renderAppsTab(apiFetch);
    const card = await findAppCard('Academy app');
    apiSend.mockRejectedValue(new Error('down'));
    fireEvent.click(within(card).getByRole('button', { name: m.actions.check }));
    expect(await within(card).findByText(m.errors.checkFailed)).toBeTruthy();
    expect(screen.queryByText(m.errors.generic)).toBeNull();
  });

  it('an invalid token says so', async () => {
    const token = { ...TOKEN, valid: false, expires_at: null };
    const result = await runCheck(metaAppCheck({ token }));
    expect(within(result).getByText(c.invalid)).toBeTruthy();
  });
});
