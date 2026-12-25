import type { StaffPaperKind } from '@ab/shared';
import { aPaperKind } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { FILE_ON, openSettings, switchOf } from '@/features/people/staff/testing/settings-host';
import type { SettingsScene } from '@/features/people/staff/testing/settings-host';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
afterEach(() => mockApi.reset());

const K = t.hr.paperKinds;
const contract = aPaperKind('contract').build();
const identity = aPaperKind('identity').build();
const ijazah = aPaperKind('ijazah').build();

async function open(items: StaffPaperKind[], scene: SettingsScene = {}) {
  mockApi.answer('GET', '/hr/paper-kinds', { items });
  mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
  await openSettings(mockApi, { stored: FILE_ON, tab: 'papers', ...scene });
  return screen.findByRole('table', { name: K.caption });
}
const rowOf = (name: string) => {
  const row = screen.getByText(name).closest('tr');
  if (!row) throw new Error(`no row of ${name}`);
  return within(row);
};
const requiredOf = (name: string) => K.requiredOf.replace('{name}', name);

describe('the kinds of papers (docs/81 §2, board SetPapers)', () => {
  it('a row says for whom, when it reminds and how long the paper is kept', async () => {
    await open([contract, identity, ijazah]);
    const first = rowOf('عقد العمل');
    for (const text of ['الجميع', '60 يومًا', '30 يومًا', '5 سنوات بعد انتهاء العمل'])
      expect(first.getByText(text)).toBeTruthy();
    expect(rowOf('الهوية').getByText('7 أيام')).toBeTruthy();
    expect(rowOf('الهوية').getByText('سنة بعد انتهاء العمل')).toBeTruthy();
    const kept = rowOf('إجازة علمية أو سند');
    for (const text of ['المعلمون', K.noReminder, K.keepNone])
      expect(kept.getByText(text)).toBeTruthy();
    expect(screen.getByText(K.keepNote)).toBeTruthy();
  });

  it('months that make no whole year stay months; the last day has its own word', async () => {
    const kept = (keep_months: number, name_ar: string) => ({ ...contract, keep_months, name_ar });
    await open([
      { ...kept(18, 'أ'), id: identity.id, remind_days: [0] },
      { ...kept(0, 'ب'), id: ijazah.id },
    ]);
    expect(rowOf('أ').getByText('18 شهرًا بعد انتهاء العمل')).toBeTruthy();
    expect(rowOf('أ').getByText(K.lastDay)).toBeTruthy();
    expect(rowOf('ب').getByText(K.keepZero)).toBeTruthy();
  });

  it('a kind that is switched off stays in the list, marked', async () => {
    await open([contract, aPaperKind('identity').off().build()]);
    expect(rowOf('الهوية').getByText(K.off)).toBeTruthy();
    expect(rowOf('عقد العمل').queryByText(K.off)).toBeNull();
  });

  it('«required» is saved at once and sends nothing else', async () => {
    mockApi.onWrite(() => {
      mockApi.answer('GET', '/hr/paper-kinds', { items: [{ ...contract, required: false }] });
      return { ...contract, required: false };
    });
    await open([contract]);
    expect(switchOf(requiredOf('عقد العمل')).checked).toBe(true);
    fireEvent.click(switchOf(requiredOf('عقد العمل')));
    await waitFor(() => expect(switchOf(requiredOf('عقد العمل')).checked).toBe(false));
    expect(mockApi.writes()).toEqual([
      { method: 'PATCH', path: `/hr/paper-kinds/${contract.id}`, body: { required: false } },
    ]);
  });

  it('a second kind pressed while the first is being saved is saved too', async () => {
    mockApi.onWrite(() => new Promise(() => undefined));
    await open([contract, identity]);
    const [first, second] = [contract, identity].map((kind) => requiredOf(kind.name_ar));
    const press = (name = '') => fireEvent.click(switchOf(name));
    press(first);
    press(first);
    press(second);
    await waitFor(() => expect(mockApi.writes()).toHaveLength(2));
    expect(mockApi.writes().map(({ path }) => path)).toEqual([
      `/hr/paper-kinds/${contract.id}`,
      `/hr/paper-kinds/${identity.id}`,
    ]);
  });

  it('a refused «required» goes back, and its own row says why', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(500, {})));
    await open([contract, identity]);
    fireEvent.click(switchOf(requiredOf('الهوية')));
    await waitFor(() => expect(screen.getAllByRole('alert')).toHaveLength(1));
    const reason = rowOf('الهوية').getByRole('alert');
    expect(reason.textContent).toBe(t.hr.settingsPage.saveError);
    expect(switchOf(requiredOf('الهوية')).checked).toBe(true);
  });

  it('settings.read alone reads the table and changes nothing', async () => {
    await open([contract], { keys: ['settings.read'] });
    expect(screen.queryByRole('button', { name: K.add })).toBeNull();
    expect(
      screen.queryByRole('button', { name: K.edit.replace('{name}', 'عقد العمل') }),
    ).toBeNull();
    const all = screen.getAllByRole<HTMLInputElement>('switch');
    expect(all).toHaveLength(2);
    expect(all.every((s) => s.disabled)).toBe(true);
  });

  it('an academy with no kind left is told what to do', async () => {
    mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
    mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
    await openSettings(mockApi, { stored: FILE_ON, tab: 'papers' });
    expect(await screen.findByText(K.empty)).toBeTruthy();
    expect(screen.getByRole('button', { name: K.add })).toBeTruthy();
  });

  it('a failed read says so', async () => {
    mockApi.onRead((request) =>
      request.path === '/hr/paper-kinds' ? Promise.reject(new ApiError(500, {})) : undefined,
    );
    mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
    await openSettings(mockApi, { stored: FILE_ON, tab: 'papers' });
    expect(await screen.findByText(K.loadError)).toBeTruthy();
  });
});
