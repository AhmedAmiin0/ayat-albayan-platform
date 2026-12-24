import { PUBLIC_CONFIG_QUERY_KEY } from '@ab/settings';
import { act, fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import {
  FILE_ON,
  hrView,
  openSettings,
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
const press = (name: string) => fireEvent.click(switchOf(name));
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

describe('switching a part (docs/81 §1)', () => {
  it('sends only that switch, and the page follows the answer', async () => {
    mockApi.onWrite(saves({ hr_enabled: true, hr_staff_file_enabled: true }));
    await openSettings(mockApi, { stored: { hr_enabled: true } });
    press(P.staff_file.name);
    expect(await screen.findByText(W.partsOn.one)).toBeTruthy();
    expect(writes()).toEqual([
      { method: 'PUT', path: '/hr/settings/parts/staff_file', body: { on: true } },
    ]);
    expect(await screen.findByRole('tab', { name: new RegExp(W.tabs.papers) })).toBeTruthy();
  });

  it('switching the module off asks nothing, keeps the parts as they are and hides their tabs', async () => {
    mockApi.onWrite(saves({ hr_staff_file_enabled: true }));
    await openSettings(mockApi, { stored: FILE_ON });
    press(P.module.name);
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
    press(P.module.name);
    await waitFor(() =>
      expect(client.getQueryState(PUBLIC_CONFIG_QUERY_KEY)?.isInvalidated).toBe(true),
    );
  });

  it('while a save is on its way the switch shows the new state and takes no second press', async () => {
    let answer: (view: unknown) => void = () => undefined;
    mockApi.onWrite(() => new Promise((resolve) => (answer = resolve)));
    await openSettings(mockApi);
    press(P.module.name);
    await waitFor(() => expect(switchOf(P.module.name).checked).toBe(true));
    press(P.module.name);
    press(P.adjustments.name);
    expect(writes()).toHaveLength(1);
    expect(switchOf(P.module.name).disabled).toBe(false);
    await act(async () => answer(hrView({ hr_enabled: true })));
  });

  it('two at once: somebody switched off the part it needs, so it is said and shown again', async () => {
    mockApi.onWrite(() => {
      mockApi.answer('GET', '/hr/settings', hrView({ hr_enabled: true }));
      return Promise.reject(new ApiError(409, { code: 'hr_part_needs' }));
    });
    await openSettings(mockApi, { stored: FILE_ON });
    press(P.pay_run.name);
    expect(await screen.findByText(W.needsFirst)).toBeTruthy();
    await waitFor(() => expect(switchOf(P.staff_file.name).checked).toBe(false));
    expect(switchOf(P.pay_run.name).checked).toBe(false);
  });

  it('a failed save goes back to what is stored and says so', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(500, {})));
    await openSettings(mockApi);
    press(P.module.name);
    expect(await screen.findByText(W.saveError)).toBeTruthy();
    expect(switchOf(P.module.name).checked).toBe(false);
  });
});
