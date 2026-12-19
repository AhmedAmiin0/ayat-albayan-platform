import { CRM_SECTIONS } from '@ab/settings';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '@ab/web-kit';
import { mockCall } from '@ab/testing/mock-call';
import { C, VIEW, showPage, withOn } from './crm-sections.testing';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@ab/web-kit/lib/http/supabase', () => ({
  supabase: { auth: { getSession: async () => ({ data: { session: { access_token: 'x' } } }) } },
}));

const toggle = (section: (typeof CRM_SECTIONS)[number]) =>
  screen.findByRole<HTMLInputElement>('switch', { name: C.rows[section].name });

afterEach(() => mockApi.reset());

describe('«أقسام التواصل» (docs/77 §5, CrmSections board)', () => {
  it('lists the ten sections with their description and extra setting, all off', async () => {
    showPage({ api: mockApi, view: VIEW });
    const table = await screen.findByRole('table', { name: C.caption });
    const heads = within(table).getAllByRole('rowheader');
    expect(heads).toHaveLength(10);
    CRM_SECTIONS.forEach((s, i) => {
      expect(heads[i]?.textContent).toContain(C.rows[s].name);
      expect(heads[i]?.textContent).toContain(C.rows[s].desc);
    });
    expect(within(table).getAllByText(C.rows.broadcasts.extra)).toHaveLength(1);
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((th) => th.textContent),
    ).toEqual([C.colSection, C.colState, C.colExtra]);
  });

  it('the banner says every section is off, then how many are on', async () => {
    showPage({ api: mockApi, view: VIEW });
    expect(await screen.findByText(C.summaryNone, { exact: false })).toBeTruthy();
    mockApi.reset();
    showPage({ api: mockApi, view: withOn(VIEW, 'inbox') });
    expect(await screen.findByText('يعمل 1 من 10 أقسام', { exact: false })).toBeTruthy();
  });

  it('the banner links to the Roles page', async () => {
    showPage({ api: mockApi, view: VIEW });
    const link = await screen.findByRole('link', { name: C.rolesLink });
    expect(link.getAttribute('href')).toBe('/admin/roles');
  });

  it('a toggle sends PUT /admin/crm/sections/<section> with only the switch', async () => {
    mockApi.onWrite(() => withOn(VIEW, 'pipeline'));
    showPage({ api: mockApi, view: VIEW });
    fireEvent.click(await toggle('pipeline'));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(mockApi.writes()[0]).toMatchObject({
      method: 'PUT',
      path: '/admin/crm/sections/pipeline',
      body: { on: true },
    });
    await waitFor(async () => expect((await toggle('pipeline')).checked).toBe(true));
  });

  it('a locked channel cannot be turned on and reads «غير متصل»', async () => {
    showPage({ api: mockApi, view: VIEW });
    expect((await toggle('instagram')).disabled).toBe(true);
    expect((await toggle('messenger')).disabled).toBe(true);
    expect(screen.getAllByText(C.states.locked)).toHaveLength(2);
    expect((await toggle('inbox')).disabled).toBe(false);
  });

  it('a refused save is said in words', async () => {
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'crm_channel_not_connected' })));
    showPage({ api: mockApi, view: VIEW });
    fireEvent.click(await toggle('ai'));
    expect(await screen.findByText(C.errors.crm_channel_not_connected)).toBeTruthy();
  });

  it('settings.read only: every switch is shown and disabled', async () => {
    showPage({ api: mockApi, view: VIEW, permissions: ['settings.read'] });
    await waitFor(async () => expect((await toggle('inbox')).disabled).toBe(true));
  });
});
