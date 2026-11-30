import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import { googleStatus } from '@/features/platform/google-sync/google.fixture';
import {
  googleTabSearch,
  googleTabSearchOf,
  googleTabs,
} from '@/features/platform/google-sync/GoogleSection';
import { renderGoogle } from '@/features/platform/google-sync/testing/google-test-utils';
import { byPath, mockCall } from '@ab/testing/mock-call';

const apiFetch = vi.hoisted(() => vi.fn());
const mockApi = mockCall();
mockApi.onRead(byPath((path: string) => apiFetch(path)));
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));

const s = t.googleSync;
const counts = googleStatus().counts;

afterEach(() => apiFetch.mockReset());

describe('Google page tabs, one card group each (UX-R2-9)', () => {
  it('four tabs; the open one names its panel', async () => {
    renderGoogle({ read: apiFetch, tab: 'students' });
    expect(await screen.findByRole('heading', { level: 2, name: s.students.title })).toBeTruthy();
    const strip = screen.getByRole('tablist', { name: s.tabs.label });
    const names = within(strip)
      .getAllByRole('tab')
      .map((tab) => tab.textContent);
    expect(names).toEqual([s.tabs.connection, s.tabs.teachers, s.tabs.students, `${s.tabs.log}1`]);
    const open = screen.getByRole('tab', { name: s.tabs.students });
    expect(open.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('tabpanel').getAttribute('aria-labelledby')).toBe(open.id);
    expect(screen.queryByRole('heading', { name: s.teachers.title })).toBeNull();
    expect(screen.queryByRole('heading', { name: s.connection.title })).toBeNull();
  });

  it('the teachers tab and the log tab each show only their own list', async () => {
    renderGoogle({ read: apiFetch, tab: 'teachers' });
    expect(await screen.findByRole('heading', { level: 2, name: s.teachers.title })).toBeTruthy();
    expect(screen.queryByRole('heading', { name: s.log.title })).toBeNull();
    expect(screen.queryByRole('heading', { name: s.students.title })).toBeNull();
  });

  it('picking a tab asks the route for it', () => {
    const onTab = vi.fn();
    renderGoogle({ read: apiFetch, onTab });
    fireEvent.click(screen.getByRole('tab', { name: new RegExp(s.tabs.log) }));
    expect(onTab).toHaveBeenCalledWith('log');
  });
});

describe('the tab options and the URL', () => {
  it('the log tab carries the failed count; no badge when nothing failed or before the status', () => {
    expect(googleTabs(counts).at(-1)).toEqual({ value: 'log', label: s.tabs.log, badge: 1 });
    expect(googleTabs({ ...counts, failed: 0 }).at(-1)).toEqual({
      value: 'log',
      label: s.tabs.log,
    });
    expect(googleTabs(undefined).at(-1)).toEqual({ value: 'log', label: s.tabs.log });
  });

  it('?tab= keeps a known tab and drops anything else', () => {
    expect(googleTabSearch.parse({ tab: 'log' })).toEqual({ tab: 'log' });
    expect(googleTabSearch.parse({ tab: 'bogus' })).toEqual({ tab: undefined });
    expect(googleTabSearch.parse({ tab: 3 })).toEqual({ tab: undefined });
    expect(googleTabSearch.parse({})).toEqual({ tab: undefined });
  });

  it('the connection tab leaves ?tab= out of the URL', () => {
    expect(googleTabSearchOf('connection')).toEqual({ tab: undefined });
    expect(googleTabSearchOf('students')).toEqual({ tab: 'students' });
  });
});
