import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { DepartmentsPage } from '@/features/people/staff/settings';
import { fileTitle, openFile } from '@/features/people/staff/testing/file-host';
import { hrRequests, hrSwitches, renderHr } from '@/features/people/staff/testing/hr-harness';
import { openList } from '@/features/people/staff/testing/list-host';
import { HUDA, TEACHING } from '@/features/people/staff/testing/people';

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

const SETTINGS = '/settings/public';
const FRESH = { known: false };
const PAGES = {
  file: { open: () => openFile(mockApi, FRESH), shown: () => fileTitle() },
  list: {
    open: () => openList(mockApi, { ...FRESH, pages: [HUDA] }),
    shown: () => screen.findByRole('link', { name: HUDA.name }),
  },
  departments: {
    open: () => {
      mockApi.answer('GET', '/hr/departments', { items: [TEACHING], without: 0 });
      return renderHr(<DepartmentsPage />, FRESH);
    },
    shown: () => screen.findByText(TEACHING.name),
  },
};
const EACH = ['file', 'list', 'departments'] as const;

describe('an address of the staff module opened after a reload', () => {
  it.each(EACH)('%s: waits for the settings, then opens', async (page) => {
    let answer: (settings: object) => void = () => undefined;
    mockApi.answer('GET', SETTINGS, new Promise<object>((resolve) => (answer = resolve)));
    PAGES[page].open();
    expect(screen.queryByRole('alert')).toBeNull();
    expect(screen.getByRole('status')).toBeTruthy();
    expect(hrRequests(mockApi)).toEqual([]);
    answer(hrSwitches(true));
    expect(await PAGES[page].shown()).toBeTruthy();
  });

  it.each(EACH)('%s: with the part off it is not found, and asks nothing', async (page) => {
    mockApi.answer('GET', SETTINGS, hrSwitches(false));
    PAGES[page].open();
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(hrRequests(mockApi)).toEqual([]);
  });

  it('settings that cannot be read are not «not found», and are asked for again', async () => {
    mockApi.answer('GET', SETTINGS, Promise.reject(new ApiError(500, {})));
    PAGES.file.open();
    expect(await screen.findByText(new RegExp(t.common.loadFailed))).toBeTruthy();
    expect(screen.queryByText(t.common.notFound)).toBeNull();
    mockApi.answer('GET', SETTINGS, hrSwitches(true));
    fireEvent.click(screen.getByRole('button', { name: t.common.retry }));
    expect(await fileTitle()).toBeTruthy();
  });
});
