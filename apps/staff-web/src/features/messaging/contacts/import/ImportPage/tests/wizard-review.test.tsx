import { refreshCrmInbox } from '@ab/client-core';
import type { CrmImport } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ImportHost } from '@/features/messaging/contacts/testing/route-hosts';
import { renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { aField, anImport, aTag } from '@/features/messaging/contacts/testing/contacts-fixture';

const mockApi = mockCall();
const blob = vi.hoisted(() => vi.fn());
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
  apiBlob: (path: string) => blob(path),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
}));

const S = t.crm.contacts.web.import;
const IMP = anImport();
const SUMMARY = {
  rows: 12,
  created: 8,
  existing: 2,
  skipped: 0,
  invalid: 2,
  repeated: 0,
  no_phone: 0,
};
const one = (patch: Partial<CrmImport>) => ({ ...IMP, ...patch });

beforeEach(() => {
  mockApi.answer('GET', '/crm/fields', { items: [aField(1)] });
  mockApi.answer('GET', '/crm/tags', { items: [aTag(1)] });
  mockApi.answer('POST', '/crm/contact-imports', IMP);
  mockApi.answer('GET', `/crm/contact-imports/${IMP.id}`, IMP);
  mockApi.answer(
    'PUT',
    `/crm/contact-imports/${IMP.id}`,
    one({ status: 'previewed', summary: SUMMARY }),
  );
});
afterEach(() => {
  mockApi.reset();
  blob.mockReset();
});

/** The server reads the import as previewed once the PUT is answered. */
const answerPreviewed = () =>
  mockApi.answer(
    'GET',
    `/crm/contact-imports/${IMP.id}`,
    one({ status: 'previewed', summary: SUMMARY }),
  );
const step = (name: string) =>
  screen.getByRole('listitem', { current: 'step' }).textContent === name;

async function upload() {
  renderContacts(<ImportHost />);
  const file = new File(['Name,Phone\nأم سلمى,0500000101\n'], 'leads.csv', { type: 'text/csv' });
  fireEvent.change(await screen.findByLabelText(S.pick), { target: { files: [file] } });
  await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
}

describe('the CSV import wizard: review and run', () => {
  it('2 → 3: the preview’s counts, the sentence, and the invalid rows’ download', async () => {
    blob.mockResolvedValue({ blob: new Blob(['x']), headers: new Headers() });
    URL.createObjectURL = vi.fn(() => 'blob:x');
    URL.revokeObjectURL = vi.fn();
    await upload();
    fireEvent.change(
      screen.getByRole('combobox', { name: S.targetOf.replace('{column}', 'Created') }),
      {
        target: { value: `field:${aField(1).id}` },
      },
    );
    fireEvent.click(screen.getByRole('radio', { name: S.rules.skip }));
    answerPreviewed();
    fireEvent.click(screen.getByRole('button', { name: S.toReview }));
    const summary = await screen.findByRole('region', { name: S.summary });
    expect(within(summary).getByText(S.counts.created).nextSibling?.textContent).toBe('8');
    expect(within(summary).getByText(S.counts.invalid).nextSibling?.textContent).toBe('2');
    expect(screen.getByText(S.explain)).toBeTruthy();
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'PUT',
        body: {
          mapping: [{ kind: 'name' }, { kind: 'phone' }, { kind: 'field', field_id: aField(1).id }],
          rule: 'skip',
          country: 'SA',
          tag_id: null,
          tag_name: null,
          owner: { kind: 'none' },
        },
      }),
    );
    fireEvent.click(screen.getByRole('button', { name: S.download.replace('{n}', '2') }));
    await waitFor(() =>
      expect(blob).toHaveBeenCalledWith(`/crm/contact-imports/${IMP.id}/invalid.csv`),
    );
  });

  it('3 → 4: a tag and «توزيع تلقائي» for everyone, then the run and its report', async () => {
    mockApi.answer('POST', `/crm/contact-imports/${IMP.id}/run`, one({ status: 'running' }));
    const client = renderContacts(<ImportHost />);
    const file = new File(['Name\n'], 'leads.csv', { type: 'text/csv' });
    fireEvent.change(await screen.findByLabelText(S.pick), { target: { files: [file] } });
    await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
    answerPreviewed();
    fireEvent.click(screen.getByRole('button', { name: S.toReview }));
    await screen.findByRole('region', { name: S.summary });
    fireEvent.change(screen.getByRole('combobox', { name: S.tag }), {
      target: { value: aTag(1).id },
    });
    fireEvent.change(screen.getByRole('combobox', { name: S.owner }), {
      target: { value: 'auto' },
    });
    mockApi.answer('GET', `/crm/contact-imports/${IMP.id}`, one({ status: 'running' }));
    fireEvent.click(screen.getByRole('button', { name: S.run }));
    expect(await screen.findByText(new RegExp(S.running))).toBeTruthy();
    expect(step(S.steps.run)).toBe(true);
    expect(mockApi.writes()).toContainEqual(
      expect.objectContaining({
        method: 'PUT',
        body: expect.objectContaining({ tag_id: aTag(1).id, owner: { kind: 'auto' } }),
      }),
    );
    expect(mockApi.writes().map((w) => w.path)).toContain(`/crm/contact-imports/${IMP.id}/run`);
    const reads = mockApi.reads().length;
    await new Promise((done) => setTimeout(done, 50));
    expect(mockApi.reads().length).toBe(reads);
    const totals = { ...SUMMARY, invalid: 2 };
    mockApi.answer('GET', `/crm/contact-imports/${IMP.id}`, one({ status: 'finished', totals }));
    const event = { kind: 'contact.import_finished', payload: { import_id: IMP.id } };
    await refreshCrmInbox(client, event);
    const report = await screen.findByRole('region', { name: S.report });
    expect(within(report).getByText(S.counts.created).nextSibling?.textContent).toBe('8');
    expect(screen.getByText(S.finished)).toBeTruthy();
  });
});
