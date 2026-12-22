import { crmContactsKeys } from '@ab/client-core';
import type { CrmImport } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import { ImportHost } from '@/features/messaging/contacts/testing/route-hosts';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { anImport } from '@/features/messaging/contacts/testing/contacts-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
}));

afterEach(() => mockApi.reset());

const S = t.crm.contacts.web.import;
const IMP = anImport();
const ONE = `/crm/contact-imports/${IMP.id}`;
const TOTALS = {
  rows: 10,
  created: 5,
  existing: 2,
  skipped: 0,
  invalid: 3,
  repeated: 0,
  no_phone: 2,
};
const at = (patch: Partial<CrmImport>) => {
  mockApi.answer('GET', '/crm/fields', { items: [] });
  mockApi.answer('GET', '/crm/tags', { items: [] });
  mockApi.answer('GET', ONE, { ...IMP, ...patch });
  return renderContacts(<ImportHost initial={IMP.id} />);
};
const count = (region: HTMLElement, label: string) =>
  within(region).getByText(label).nextSibling?.textContent;

describe('the run, from the import id in the route', () => {
  it('coming back to a finished import shows its report, the no-number rows and the download', async () => {
    at({ status: 'finished', totals: TOTALS });
    const report = await screen.findByRole('region', { name: S.report });
    expect(screen.getByText(S.finished)).toBeTruthy();
    expect(count(report, S.counts.no_phone)).toBe('2');
    expect(count(report, S.counts.invalid)).toBe('3');
    expect(screen.getByRole('button', { name: S.download.replace('{n}', '3') })).toBeTruthy();
    expect(screen.queryByRole('button', { name: S.resume })).toBeNull();
  });

  it.each(['fill', 'replace', 'skip'] as const)(
    'the report names what the «%s» rule did to the people already there',
    async (rule) => {
      at({ status: 'finished', totals: TOTALS, rule });
      const report = await screen.findByRole('region', { name: S.report });
      expect(count(report, S.existingDone[rule])).toBe('2');
    },
  );

  it('a failed import offers «أكمل الاستيراد», which runs it again', async () => {
    at({ status: 'failed', totals: TOTALS });
    mockApi.answer('POST', `${ONE}/run`, { ...IMP, status: 'running' });
    expect((await screen.findByRole('alert')).textContent).toContain(S.failed);
    mockApi.answer('GET', ONE, { ...IMP, status: 'running', totals: TOTALS });
    fireEvent.click(await screen.findByRole('button', { name: S.resume }));
    await waitFor(() => expect(mockApi.writes().map((w) => w.path)).toContain(`${ONE}/run`));
    expect(await screen.findByText(new RegExp(S.running))).toBeTruthy();
  });

  it('a resume that fails says so in the alert, and a new attempt clears it', async () => {
    at({ status: 'failed', totals: TOTALS });
    mockApi.onWrite(() => Promise.reject(new ApiError(500)));
    fireEvent.click(await screen.findByRole('button', { name: S.resume }));
    expect(await screen.findByText(t.crm.contacts.common.errors.failed)).toBeTruthy();
    mockApi.reset('write');
    mockApi.answer('POST', `${ONE}/run`, { ...IMP, status: 'running' });
    fireEvent.click(screen.getByRole('button', { name: S.resume }));
    await waitFor(() => expect(screen.queryByText(t.crm.contacts.common.errors.failed)).toBeNull());
  });

  it('a run whose answer was lost: no alert beside the running, then finished import', async () => {
    const client = at({ status: 'failed', totals: TOTALS });
    mockApi.onWrite(() => Promise.reject(new ApiError(500)));
    fireEvent.click(await screen.findByRole('button', { name: S.resume }));
    expect(await screen.findByText(t.crm.contacts.common.errors.failed)).toBeTruthy();
    mockApi.answer('GET', ONE, { ...IMP, status: 'running', totals: TOTALS });
    await client.invalidateQueries({ queryKey: crmContactsKeys.import(IMP.id) });
    expect(await screen.findByText(new RegExp(S.running))).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
    mockApi.answer('GET', ONE, { ...IMP, status: 'finished', totals: TOTALS });
    await client.invalidateQueries({ queryKey: crmContactsKeys.import(IMP.id) });
    expect(await screen.findByText(S.finished)).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a 409 import_started on the preview goes to the run', async () => {
    at({ status: 'uploaded' });
    await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'import_started' })));
    mockApi.answer('GET', ONE, { ...IMP, status: 'running' });
    fireEvent.click(screen.getByRole('button', { name: S.toReview }));
    expect(await screen.findByText(new RegExp(S.running))).toBeTruthy();
  });
});
