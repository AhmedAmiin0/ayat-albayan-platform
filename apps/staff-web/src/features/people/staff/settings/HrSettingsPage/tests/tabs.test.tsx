import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { aPaperKind } from '@ab/shared/testing';
import { ApiError, t } from '@ab/web-kit';
import { HrSettingsPage } from '@/features/people/staff/settings';
import { hrRequests, renderHr } from '@/features/people/staff/testing/hr-harness';
import { FILE_ON, openSettings } from '@/features/people/staff/testing/settings-host';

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

const W = t.hr.settingsPage;
const lists = () => {
  mockApi.answer('GET', '/hr/paper-kinds', { items: [aPaperKind('contract').build()] });
  mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
};
const tabs = () => screen.getAllByRole('tab').map((tab) => tab.textContent);
const openTab = () => screen.getByRole('tab', { selected: true }).textContent;

describe('the tabs of /admin/settings/hr', () => {
  it('the staff file off: the parts alone, and neither list is asked for', async () => {
    await openSettings(mockApi, { stored: { hr_enabled: true } });
    expect(tabs()).toEqual([W.tabs.parts]);
    expect(hrRequests(mockApi).map((r) => r.path)).toEqual(['/hr/settings']);
  });

  it('on: the papers and the departments with their counts, and no tab of a part not built', async () => {
    lists();
    await openSettings(mockApi, { stored: { ...FILE_ON, hr_pay_run_enabled: true } });
    await waitFor(() =>
      expect(tabs()).toEqual([W.tabs.parts, `${W.tabs.papers}1`, `${W.tabs.departments}0`]),
    );
  });

  it('the chosen tab shows its own list; the panel is named by its tab', async () => {
    lists();
    await openSettings(mockApi, { stored: FILE_ON });
    fireEvent.click(screen.getByRole('tab', { name: new RegExp(W.tabs.papers) }));
    const panel = screen.getByRole('tabpanel', { name: new RegExp(W.tabs.papers) });
    expect(await within(panel).findByRole('table', { name: t.hr.paperKinds.caption })).toBeTruthy();
  });

  it('an address with a tab that is not there opens the parts', async () => {
    await openSettings(mockApi, { tab: 'papers' });
    expect(openTab()).toBe(W.tabs.parts);
    expect(screen.getByRole('switch', { name: t.hr.parts.module.name })).toBeTruthy();
  });

  it('loading keeps the head; a failed read says so and can be tried again', async () => {
    mockApi.answer('GET', '/hr/settings', new Promise(() => undefined));
    renderHr(<HrSettingsPage head={<h1>head</h1>} tab="parts" onTab={() => undefined} />);
    expect(screen.getByRole('heading', { name: 'head' })).toBeTruthy();
    expect(screen.queryByRole('tablist')).toBeNull();
    mockApi.reset();
    mockApi.onRead(() => Promise.reject(new ApiError(500, {})));
    renderHr(<HrSettingsPage head={<h1>head</h1>} tab="parts" onTab={() => undefined} />);
    expect(await screen.findByText(W.loadError)).toBeTruthy();
    expect(screen.getByRole('button', { name: t.common.retry })).toBeTruthy();
  });
});
