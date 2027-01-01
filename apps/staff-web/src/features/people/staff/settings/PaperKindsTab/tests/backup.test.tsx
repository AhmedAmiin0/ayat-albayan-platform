import { fireEvent, screen, waitFor } from '@testing-library/react';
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

const BACKUP = t.hr.settings.papers_backup;

beforeEach(() => {
  mockApi.answer('GET', '/hr/paper-kinds', { items: [] });
  mockApi.answer('GET', '/hr/departments', { items: [], without: 0 });
});
afterEach(() => mockApi.reset());

describe('the copy of the papers on Google Drive (hr_papers_backup)', () => {
  it('is off as it starts, says what it means, and is saved at once with nothing else', async () => {
    mockApi.onWrite(() => {
      mockApi.answer('GET', '/hr/settings', hrView({ ...FILE_ON, hr_papers_backup: true }));
      return hrView({ ...FILE_ON, hr_papers_backup: true });
    });
    await openSettings(mockApi, { stored: FILE_ON, tab: 'papers' });
    expect(await screen.findByText(BACKUP.desc)).toBeTruthy();
    expect(switchOf(BACKUP.name).checked).toBe(false);
    fireEvent.click(switchOf(BACKUP.name));
    await waitFor(() => expect(switchOf(BACKUP.name).checked).toBe(true));
    expect(mockApi.writes()).toEqual([
      { method: 'PATCH', path: '/hr/settings', body: { papers_backup: true } },
    ]);
  });

  it('shows the choice while it is being saved, and a second press sends nothing', async () => {
    mockApi.onWrite(() => new Promise(() => undefined));
    await openSettings(mockApi, { stored: FILE_ON, tab: 'papers' });
    fireEvent.click(await screen.findByRole('switch', { name: BACKUP.name }));
    await waitFor(() => expect(switchOf(BACKUP.name).checked).toBe(true));
    fireEvent.click(switchOf(BACKUP.name));
    expect(mockApi.writes()).toHaveLength(1);
  });

  it('a refused save goes back and says so', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(500, {})));
    await openSettings(mockApi, { stored: FILE_ON, tab: 'papers' });
    fireEvent.click(await screen.findByRole('switch', { name: BACKUP.name }));
    expect(await screen.findByText(t.hr.settingsPage.saveError)).toBeTruthy();
    expect(switchOf(BACKUP.name).checked).toBe(false);
  });
});
