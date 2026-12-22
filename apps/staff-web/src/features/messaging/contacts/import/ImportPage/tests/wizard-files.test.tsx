import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { ImportHost } from '@/features/messaging/contacts/testing/route-hosts';
import { ALL_KEYS, renderContacts } from '@/features/messaging/contacts/testing/contacts-harness';
import { anImport, aTag } from '@/features/messaging/contacts/testing/contacts-fixture';

const mockApi = mockCall();
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async () => ({
  Link: (await import('@/features/messaging/contacts/testing/fake-link')).FakeLink,
}));

const S = t.crm.contacts.web.import;
const E = t.crm.contacts.common.errors;
const IMP = anImport();
const SUMMARY = { rows: 1, created: 1, existing: 0, skipped: 0, invalid: 0, repeated: 0 };

beforeEach(() => {
  mockApi.answer('GET', '/crm/fields', { items: [] });
  mockApi.answer('GET', '/crm/tags', { items: [aTag(1)] });
  mockApi.answer('POST', '/crm/contact-imports', IMP);
  mockApi.answer('GET', `/crm/contact-imports/${IMP.id}`, IMP);
});
afterEach(() => mockApi.reset());

const pick = async (file: File) =>
  fireEvent.change(await screen.findByLabelText(S.pick), { target: { files: [file] } });

describe('the file is checked before the upload', () => {
  it.each([
    [new File(['a'], 'list.txt'), E.not_csv],
    [new File([], 'list.csv'), E.empty_file],
  ])('%s is refused with its words and never sent', async (file, words) => {
    renderContacts(<ImportHost />);
    await pick(file);
    expect(await screen.findByText(words)).toBeTruthy();
    expect(mockApi.writes()).toEqual([]);
  });

  it('a file over 5 MB is refused before the upload', async () => {
    renderContacts(<ImportHost />);
    const big = new File(['a'], 'big.csv');
    Object.defineProperty(big, 'size', { value: 5 * 1024 * 1024 + 1 });
    await pick(big);
    expect(await screen.findByText(E.file_too_large)).toBeTruthy();
    expect(mockApi.writes()).toEqual([]);
  });
});

describe('a tag typed in the wizard', () => {
  it('goes as tag_name in the settings, without tags.manage and without making the tag', async () => {
    const keys = ALL_KEYS.filter((k) => k !== 'tags.manage');
    mockApi.answer('PUT', `/crm/contact-imports/${IMP.id}`, {
      ...IMP,
      status: 'previewed',
      summary: SUMMARY,
    });
    mockApi.answer('POST', `/crm/contact-imports/${IMP.id}/run`, { ...IMP, status: 'running' });
    renderContacts(<ImportHost />, { keys });
    await pick(new File(['Name,Phone\n'], 'leads.csv'));
    fireEvent.click(await screen.findByRole('button', { name: S.toReview }));
    fireEvent.change(await screen.findByLabelText(S.newTag), { target: { value: ' مهتم ' } });
    fireEvent.click(screen.getByRole('button', { name: S.run }));
    await waitFor(() =>
      expect(mockApi.writes().map((w) => w.path)).toContain(`/crm/contact-imports/${IMP.id}/run`),
    );
    const puts = mockApi.writes().filter((w) => w.method === 'PUT');
    expect(puts.at(-1)?.body).toMatchObject({ tag_id: null, tag_name: 'مهتم' });
    expect(mockApi.writes().map((w) => w.path)).not.toContain('/crm/tags');
  });
});
