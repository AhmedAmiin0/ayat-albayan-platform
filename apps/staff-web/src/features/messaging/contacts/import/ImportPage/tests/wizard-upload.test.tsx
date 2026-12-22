import type { CrmImport } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ImportHost } from '@/features/messaging/contacts/testing/route-hosts';
import { renderContacts, ALL_KEYS } from '@/features/messaging/contacts/testing/contacts-harness';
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

const step = (name: string) =>
  screen.getByRole('listitem', { current: 'step' }).textContent === name;

async function upload() {
  renderContacts(<ImportHost />);
  const file = new File(['Name,Phone\nأم سلمى,0500000101\n'], 'leads.csv', { type: 'text/csv' });
  fireEvent.change(await screen.findByLabelText(S.pick), { target: { files: [file] } });
  await screen.findByText(S.mapIntro.replace('{file}', IMP.file_name));
}

describe('the CSV import wizard: upload and mapping', () => {
  it('needs contacts.import: without it the page is not found', async () => {
    renderContacts(<ImportHost />, { keys: ALL_KEYS.filter((k) => k !== 'contacts.import') });
    expect(await screen.findByText(t.common.notFound)).toBeTruthy();
    expect(mockApi.requests()).toEqual([]);
  });

  it('1 → 2: the file goes up as base64; the guesses fill the column table', async () => {
    await upload();
    expect(step(S.steps.map)).toBe(true);
    const sent = mockApi.writes()[0];
    expect(sent).toMatchObject({ method: 'POST', path: '/crm/contact-imports' });
    expect(sent?.body).toMatchObject({ file_name: 'leads.csv', data_base64: expect.any(String) });
    const name = screen.getByRole('combobox', { name: S.targetOf.replace('{column}', 'Name') });
    expect((name as HTMLSelectElement).value).toBe('name');
    const created = screen.getByRole('combobox', {
      name: S.targetOf.replace('{column}', 'Created'),
    });
    expect(created.closest('tr')?.textContent).toContain(S.status.ignored);
    expect(screen.getByRole('radio', { name: S.rules.fill })).toHaveProperty('checked', true);
  });

  it('a phone keeps two columns: the sample under the column, the status under its field', async () => {
    await upload();
    const pick = screen.getByRole('combobox', { name: S.targetOf.replace('{column}', 'Created') });
    expect(pick.closest('td')?.textContent).toContain(S.status.ignored);
    const column = screen.getAllByText('Created')[0]?.closest('td');
    expect(column?.textContent).toContain('2026-11-02');
    const narrowOnly = screen.getAllByText(S.columns.sample)[0];
    expect(narrowOnly?.className).toContain('max-sm:hidden');
  });

  it('a refused file says why and stays on step 1', async () => {
    const { ApiError } = await import('@ab/web-kit');
    mockApi.reset('write');
    mockApi.onWrite(() => Promise.reject(new ApiError(400, { code: 'too_many_rows' })));
    renderContacts(<ImportHost />);
    const file = new File(['x'], 'big.csv', { type: 'text/csv' });
    fireEvent.change(await screen.findByLabelText(S.pick), { target: { files: [file] } });
    expect(await screen.findByText(S.errors.too_many_rows)).toBeTruthy();
    expect(step(S.steps.upload)).toBe(true);
  });

  it('a failed preview says so on step 2 instead of doing nothing', async () => {
    await upload();
    mockApi.reset('write');
    mockApi.onWrite(() => Promise.reject(new Error('offline')));
    fireEvent.click(screen.getByRole('button', { name: S.toReview }));
    expect(await screen.findByText(t.crm.contacts.common.errors.failed)).toBeTruthy();
    expect(step(S.steps.map)).toBe(true);
  });

  it('back from step 2 returns to the upload', async () => {
    await upload();
    fireEvent.click(screen.getByRole('button', { name: S.back }));
    expect(step(S.steps.upload)).toBe(true);
  });
});
