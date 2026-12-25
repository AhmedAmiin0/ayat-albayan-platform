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
const ALL_ON = {
  ...FILE_ON,
  hr_leave_requests_enabled: true,
  hr_pay_run_enabled: true,
  hr_leave_lessons_enabled: true,
  hr_adjustments_enabled: true,
};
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

  it('a part switched on under the module that is off waits, and says for what', async () => {
    await openSettings(mockApi, { stored: { hr_staff_file_enabled: true } });
    const row = rowOf(P.staff_file.name);
    expect(row.getByText(W.waits.replace('{part}', P.module.name))).toBeTruthy();
    expect(row.getByText(W.words.waiting)).toBeTruthy();
    expect(switchOf(P.staff_file.name).checked).toBe(true);
    expect(screen.getByText(W.partsNone)).toBeTruthy();
  });

  it.each(['leave_requests', 'pay_run', 'adjustments'] as const)(
    '%s does not exist yet: it says so, and its switch is off and takes no press',
    async (part) => {
      await openSettings(mockApi, { stored: ALL_ON });
      expect(rowOf(P[part].name).getByText(W.notBuilt)).toBeTruthy();
      expect(switchOf(P[part].name).checked).toBe(false);
      expect(switchOf(P[part].name).disabled).toBe(true);
    },
  );

  it('a part that does not exist yet is not counted', async () => {
    await openSettings(mockApi, { stored: { hr_enabled: true, hr_adjustments_enabled: true } });
    expect(screen.getByText(W.partsNone)).toBeTruthy();
    expect(rowOf(P.leave_requests.name).queryByText(/يحتاج إلى/)).toBeNull();
  });

  it('only a part that is built and works leads to its settings', async () => {
    await openSettings(mockApi, { stored: ALL_ON });
    const links = screen.getAllByRole('link');
    expect(links.map((link) => link.getAttribute('href'))).toEqual([
      '/admin/settings/hr?tab=papers',
    ]);
    expect(links[0]?.getAttribute('aria-label')).toBe(
      W.partSettingsOf.replace('{part}', P.staff_file.name),
    );
  });

  it('one part of the three works: it is counted, and «all» is not said above two that do not', async () => {
    await openSettings(mockApi, { stored: FILE_ON });
    expect(screen.getByText(W.partsOn.one)).toBeTruthy();
    expect(screen.queryByText(W.partsAll)).toBeNull();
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
