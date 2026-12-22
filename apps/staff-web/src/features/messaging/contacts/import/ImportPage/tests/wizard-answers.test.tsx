import { refreshCrmInbox } from '@ab/client-core';
import type { CrmImport } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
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
const FAILED = t.crm.contacts.common.errors.failed;
const IMP = anImport();
const ONE = `/crm/contact-imports/${IMP.id}`;
const SUMMARY = {
  rows: 12,
  created: 8,
  existing: 2,
  skipped: 0,
  invalid: 0,
  repeated: 0,
  no_phone: 0,
};
const one = (patch: Partial<CrmImport>) => ({ ...IMP, ...patch });
const PREVIEWED = one({ status: 'previewed', summary: SUMMARY });
const wrote = (method: string) => () => mockApi.writes().some((w) => w.method === method);
/** The import as the server reads it after the writes seen so far. */
const serverRead = (): CrmImport =>
  [
    { seen: wrote('POST'), imp: one({ status: 'finished', totals: SUMMARY }) },
    { seen: wrote('PUT'), imp: PREVIEWED },
  ].find((s) => s.seen())?.imp ?? IMP;

function open(read: () => CrmImport) {
  mockApi.answer('GET', '/crm/fields', { items: [] });
  mockApi.answer('GET', '/crm/tags', { items: [] });
  mockApi.onRead(read);
  return renderContacts(<ImportHost initial={IMP.id} />);
}
const toReview = async () => {
  await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
  fireEvent.click(screen.getByRole('button', { name: S.toReview }));
  await screen.findByRole('region', { name: S.summary });
};

describe('the import answers and their errors', () => {
  it('a run answered «running» whose next read says finished shows the report', async () => {
    open(serverRead);
    mockApi.answer('PUT', ONE, PREVIEWED);
    mockApi.answer('POST', `${ONE}/run`, one({ status: 'running' }));
    await toReview();
    fireEvent.click(screen.getByRole('button', { name: S.run }));
    expect(await screen.findByRole('region', { name: S.report })).toBeTruthy();
    expect(screen.getByText(S.finished)).toBeTruthy();
    expect(screen.queryByText(new RegExp(S.running))).toBeNull();
  });

  it('a 409 import_started leaves no alert beside the run', async () => {
    let started = false;
    open(() => (started ? one({ status: 'running' }) : IMP));
    await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
    mockApi.onWrite(() => {
      started = true;
      return Promise.reject(new ApiError(409, { code: 'import_started' }));
    });
    fireEvent.click(screen.getByRole('button', { name: S.toReview }));
    expect(await screen.findByText(new RegExp(S.running))).toBeTruthy();
    expect(screen.queryByRole('alert')).toBeNull();
  });

  it('a failed preview is not shown beside the report of an import that then finished', async () => {
    let finished = false;
    const client = open(() => (finished ? one({ status: 'finished', totals: SUMMARY }) : IMP));
    await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
    mockApi.onWrite(() => Promise.reject(new ApiError(500)));
    fireEvent.click(screen.getByRole('button', { name: S.toReview }));
    expect(await screen.findByText(FAILED)).toBeTruthy();
    finished = true;
    await refreshCrmInbox(client, {
      kind: 'contact.import_finished',
      payload: { import_id: IMP.id },
    });
    await screen.findByRole('region', { name: S.report });
    expect(screen.queryByText(FAILED)).toBeNull();
  });

  it('going back from the review clears the failed run', async () => {
    open(() => (wrote('PUT')() ? PREVIEWED : IMP));
    mockApi.onWrite((w) => (w.method === 'PUT' ? PREVIEWED : Promise.reject(new ApiError(500))));
    await toReview();
    fireEvent.click(screen.getByRole('button', { name: S.run }));
    expect(await screen.findByText(FAILED)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: S.back }));
    await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
    expect(screen.queryByText(FAILED)).toBeNull();
  });

  it('a new file after a failed preview opens the columns without the old error', async () => {
    open(() => IMP);
    await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
    mockApi.onWrite(() => Promise.reject(new ApiError(500)));
    fireEvent.click(screen.getByRole('button', { name: S.toReview }));
    expect(await screen.findByText(FAILED)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: S.back }));
    mockApi.reset('write');
    mockApi.answer('POST', '/crm/contact-imports', IMP);
    const file = new File(['Name\n'], 'leads.csv', { type: 'text/csv' });
    fireEvent.change(await screen.findByLabelText(S.pick), { target: { files: [file] } });
    await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
    await waitFor(() => expect(mockApi.writes()).toHaveLength(1));
    expect(screen.queryByText(FAILED)).toBeNull();
  });
});
