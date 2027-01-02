import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  FILE_ON,
  hrView,
  openSettings,
  pressSwitch,
  switchOf,
} from '@/features/people/staff/testing/settings-host';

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
const writes = () => mockApi.writes().map(({ method, path, body }) => ({ method, path, body }));

/** The stored switches change with the write, as they do on the server. */
const saves = (stored: Parameters<typeof hrView>[0]) => () => {
  mockApi.answer('GET', '/hr/settings', hrView(stored));
  return hrView(stored);
};

beforeEach(() => {
  mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
  mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
});
afterEach(() => mockApi.reset());

describe('switching a part (docs/83 §1)', () => {
  it('sends only that switch, and the page follows the answer', async () => {
    mockApi.onWrite(saves({ hr_enabled: true, hr_staff_file_enabled: true }));
    await openSettings(mockApi, { stored: { hr_enabled: true } });
    pressSwitch(P.staff_file.name);
    expect(await screen.findByText(W.partsOn.one)).toBeTruthy();
    expect(writes()).toEqual([
      { method: 'PUT', path: '/hr/settings/parts/staff_file', body: { on: true } },
    ]);
    expect(await screen.findByRole('tab', { name: new RegExp(W.tabs.papers) })).toBeTruthy();
  });

  it('switching the module off asks nothing, keeps the parts as they are and hides their tabs', async () => {
    mockApi.onWrite(saves({ hr_staff_file_enabled: true }));
    await openSettings(mockApi, { stored: FILE_ON });
    pressSwitch(P.module.name);
    expect(await screen.findByText(W.partsNone)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(switchOf(P.staff_file.name).checked).toBe(true);
    expect(screen.queryByRole('tab', { name: new RegExp(W.tabs.papers) })).toBeNull();
    expect(writes()).toEqual([
      { method: 'PUT', path: '/hr/settings/parts/module', body: { on: false } },
    ]);
  });

  it('the menu follows: a switch makes the public settings stale too', async () => {
    mockApi.onWrite(saves({ hr_enabled: true }));
    const client = await openSettings(mockApi);
    pressSwitch(P.module.name);
    await waitFor(() =>
      expect(client.getQueryState(PUBLIC_CONFIG_QUERY_KEY)?.isInvalidated).toBe(true),
    );
  });

  it('while a save is on its way that switch takes no second press, and another one is saved', async () => {
    const answers: ((view: unknown) => void)[] = [];
    mockApi.onWrite(() => new Promise((resolve) => answers.push(resolve)));
    await openSettings(mockApi);
    pressSwitch(P.module.name);
    await waitFor(() => expect(switchOf(P.module.name).checked).toBe(true));
    pressSwitch(P.module.name);
    pressSwitch(P.leave_lessons.name);
    await waitFor(() => expect(answers).toHaveLength(2));
    expect(writes().map(({ path }) => path)).toEqual([
      '/hr/settings/parts/module',
      '/hr/settings/parts/leave_lessons',
    ]);
    const stored = { hr_enabled: true, hr_leave_lessons_enabled: true };
    mockApi.answer('GET', '/hr/settings', hrView(stored));
    await act(async () => answers.forEach((answer) => answer(hrView(stored))));
    expect(switchOf(P.module.name).checked).toBe(true);
    expect(switchOf(P.leave_lessons.name).checked).toBe(true);
  });
});

describe('before a part is turned on (docs/83-hr.md §1)', () => {
  const O = W.older;

  it('the page says what older apps and pages then cannot do', async () => {
    await openSettings(mockApi);
    const said = screen.getByRole('region', { name: O.title });
    for (const line of [O.condition, O.roles, O.lessons]) expect(said.textContent).toContain(line);
  });

  it('turning it on asks first, and a no saves nothing', async () => {
    await openSettings(mockApi);
    fireEvent.click(switchOf(P.leave_lessons.name));
    const dialog = screen.getByRole('dialog', {
      name: O.ask.replace('{part}', P.leave_lessons.name),
    });
    expect(dialog.textContent).toContain(O.lessons);
    fireEvent.click(within(dialog).getByRole('button', { name: t.common.cancel }));
    expect(screen.queryByRole('dialog')).toBeNull();
    expect(switchOf(P.leave_lessons.name).checked).toBe(false);
    expect(writes()).toEqual([]);
  });
});
