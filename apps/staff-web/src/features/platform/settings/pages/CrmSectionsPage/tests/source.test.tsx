import { aPipelinesView } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ApiError, t } from '@ab/web-kit';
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

afterEach(() => mockApi.reset());
const S = t.crm.pipeline.source;
const ON = withOn(VIEW, 'pipeline');
const radio = (name: string) => screen.findByRole<HTMLInputElement>('radio', { name });
const pipelineRow = async () =>
  (await screen.findByRole('rowheader', { name: new RegExp(C.rows.pipeline.name) })).closest('tr');

describe('the stage source on «أقسام التواصل»', () => {
  it('lead statuses picked; custom offered while a pipeline is usable', async () => {
    mockApi.answer('GET', '/crm/pipelines', aPipelinesView().build());
    showPage({ api: mockApi, view: ON });
    expect((await radio(S.leadStatus)).checked).toBe(true);
    expect((await radio(S.custom)).disabled).toBe(false);
  });

  it('custom picked', async () => {
    mockApi.answer('GET', '/crm/pipelines', aPipelinesView().custom().build());
    showPage({ api: mockApi, view: ON });
    expect((await radio(S.custom)).checked).toBe(true);
  });

  it('read-only without settings.write: the source in words, no choice', async () => {
    mockApi.answer('GET', '/crm/pipelines', aPipelinesView().custom().build());
    showPage({ api: mockApi, view: ON, permissions: ['settings.read'] });
    const row = await pipelineRow();
    expect(await within(row ?? document.body).findByText(S.custom)).toBeTruthy();
    expect(screen.queryByRole('radio')).toBeNull();
  });

  it('custom disabled with its reason while no pipeline is usable', async () => {
    mockApi.answer('GET', '/crm/pipelines', aPipelinesView().empty().build());
    showPage({ api: mockApi, view: ON });
    expect((await radio(S.custom)).disabled).toBe(true);
    expect(screen.getByText(t.crm.pipeline.errors.pipeline_missing)).toBeTruthy();
  });

  it('saving sends PUT source; a 409 is shown inline', async () => {
    mockApi.answer('GET', '/crm/pipelines', aPipelinesView().build());
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'pipeline_missing' })));
    showPage({ api: mockApi, view: ON });
    fireEvent.click(await radio(S.custom));
    await waitFor(() =>
      expect(mockApi.writes()[0]).toMatchObject({
        method: 'PUT',
        path: '/admin/crm/pipeline/source',
        body: { source: 'custom' },
      }),
    );
    expect(await screen.findByText(t.crm.pipeline.errors.pipeline_missing)).toBeTruthy();
  });

  it('the section off: today’s fixed words, and no pipelines request', async () => {
    showPage({ api: mockApi, view: VIEW });
    expect(await screen.findByText(C.rows.pipeline.extra)).toBeTruthy();
    expect(mockApi.requests().filter((r) => r.path.startsWith('/crm/'))).toEqual([]);
  });
});
