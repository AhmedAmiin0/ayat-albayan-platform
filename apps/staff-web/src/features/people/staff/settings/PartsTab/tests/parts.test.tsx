import { screen, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { FILE_ON, openSettings, switchOf } from '@/features/people/staff/testing/settings-host';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));

const W = t.hr.settingsPage;
const P = t.hr.parts;
const listOf = (name: string) =>
  within(screen.getByRole('list', { name }))
    .getAllByRole('switch')
    .map((input) => input.getAttribute('aria-label'));
const rowOf = (name: string) => {
  const row = switchOf(name).closest('li');
  if (!row) throw new Error(`no row of ${name}`);
  return within(row);
};

beforeEach(() => {
  mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
  mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
});
afterEach(() => mockApi.reset());

describe('the parts of «الموظفون» (docs/81 §1, board Main)', () => {
  it('three parts under the module, two that stand alone, all off as they start', async () => {
    await openSettings(mockApi);
    expect(listOf(P.module.name)).toEqual([
      P.staff_file.name,
      P.leave_requests.name,
      P.pay_run.name,
    ]);
    expect(listOf(W.alone.title)).toEqual([P.leave_lessons.name, P.adjustments.name]);
    expect(screen.getAllByRole<HTMLInputElement>('switch').some((s) => s.checked)).toBe(false);
    expect(screen.getByText(W.partsNone)).toBeTruthy();
    expect(screen.getByText(W.alone.desc)).toBeTruthy();
  });

  it('each row says what the part does and who uses it', async () => {
    await openSettings(mockApi, { stored: FILE_ON });
    const row = rowOf(P.staff_file.name);
    expect(row.getByText(P.staff_file.desc)).toBeTruthy();
    expect(row.getByText(W.usedBy.replace('{who}', W.users.staff_file))).toBeTruthy();
  });

  it('the module counts its own parts that work, not the two that stand alone', async () => {
    const stored = { ...FILE_ON, hr_leave_requests_enabled: true, hr_adjustments_enabled: true };
    await openSettings(mockApi, { stored });
    expect(screen.getByText(W.partsOn.two)).toBeTruthy();
  });

  it('a part switched on under the module that is off waits, and says for what', async () => {
    await openSettings(mockApi, { stored: { hr_staff_file_enabled: true } });
    const row = rowOf(P.staff_file.name);
    expect(row.getByText(W.waits.replace('{part}', P.module.name))).toBeTruthy();
    expect(row.getByText(W.words.waiting)).toBeTruthy();
    expect(switchOf(P.staff_file.name).checked).toBe(true);
    expect(screen.getByText(W.partsNone)).toBeTruthy();
  });

  it('a part whose needed part is off cannot be switched on, and says which it needs', async () => {
    await openSettings(mockApi, { stored: { hr_enabled: true, hr_pay_run_enabled: true } });
    const needs = W.needs.replace('{part}', P.staff_file.name);
    expect(rowOf(P.leave_requests.name).getByText(needs)).toBeTruthy();
    expect(switchOf(P.leave_requests.name).disabled).toBe(true);
    // Left on from before: it waits for the same part, and it can still be switched off.
    const waits = W.waits.replace('{part}', P.staff_file.name);
    expect(rowOf(P.pay_run.name).getByText(waits)).toBeTruthy();
    expect(switchOf(P.pay_run.name).disabled).toBe(false);
  });

  it('only a part that is built and works leads to its settings', async () => {
    const stored = {
      ...FILE_ON,
      hr_leave_requests_enabled: true,
      hr_pay_run_enabled: true,
      hr_leave_lessons_enabled: true,
      hr_adjustments_enabled: true,
    };
    await openSettings(mockApi, { stored });
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/admin/settings/hr?tab=papers',
    ]);
    expect(links[0]?.getAttribute('aria-label')).toBe(
      W.partSettingsOf.replace('{part}', P.staff_file.name),
    );
    expect(screen.getByText(W.partsAll)).toBeTruthy();
  });

  it('while the staff file is off there is no way to its settings', async () => {
    await openSettings(mockApi, { stored: { hr_staff_file_enabled: true } });
    expect(screen.queryAllByRole('link')).toEqual([]);
  });

  it('settings.read alone sees every switch, and none can be pressed', async () => {
    await openSettings(mockApi, { stored: FILE_ON, keys: ['settings.read'] });
    const switches = screen.getAllByRole<HTMLInputElement>('switch');
    expect(switches).toHaveLength(6);
    expect(switches.every((s) => s.disabled)).toBe(true);
  });
});
