import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { PAPER_MAX_BYTES } from '@ab/shared';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  button,
  dialogOf,
  fileTitle,
  IDENTITY,
  KINDS,
  openFile,
  sentOf,
} from '@/features/people/staff/testing/file-host';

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
const upload = vi.hoisted(() => vi.fn());
vi.mock('@/lib/storage/upload-slot', async () => {
  const { signedUploader } = await import('@ab/client-core');
  return { signedUpload: signedUploader(upload) };
});

const F = t.hr.file.papers.form;
const E = t.hr.papers.errors;
const SLOT = {
  bucket: 'staff',
  path: 'papers/one',
  token: 'tok',
  signed_url: 'https://files.test/x',
};
const [, IDENTITY_KIND, IJAZAH] = KINDS.map(({ id }) => id);
const pdf = (size = 10) => {
  const file = new File(['x'], 'scan.pdf', { type: 'application/pdf' });
  Object.defineProperty(file, 'size', { value: size });
  return file;
};
const pick = (file: File) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^(${F.pick}|${F.pickOther})`)), {
    target: { files: [file] },
  });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
const submit = () => fireEvent.click(button(F.submit));
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

async function openAdd() {
  upload.mockReset().mockResolvedValue({ error: null });
  const store = openFile(mockApi, { tab: 'papers' });
  mockApi.onWrite(({ path }) => (path.endsWith('upload-url') ? SLOT : IDENTITY));
  await fileTitle(store.file.name);
  fireEvent.click(await screen.findByRole('button', { name: t.hr.file.papers.add }));
  return dialogOf(t.hr.file.papers.add);
}

describe('adding a paper', () => {
  it('sends the file first, then the paper with what was written', async () => {
    await openAdd();
    type(F.kind, IJAZAH ?? '');
    pick(pdf());
    type(F.title, 'إجازة حفص');
    submit();
    await closed();
    expect(sentOf(mockApi).map(({ body }) => body)).toEqual([
      { mime: 'application/pdf', size: 10 },
      {
        kind_id: IJAZAH,
        path: SLOT.path,
        title: 'إجازة حفص',
        valid_until: null,
        replaces: null,
        contract_id: null,
      },
    ]);
    expect(upload).toHaveBeenCalledTimes(1);
  });

  it('a wrong type or a large file is said at once, and nothing leaves the page', async () => {
    const dialog = await openAdd();
    expect(dialog.getByText(F.fileHint)).toBeTruthy();
    pick(new File(['x'], 'notes.txt', { type: 'text/plain' }));
    expect(await dialog.findByText(E.paper_type)).toBeTruthy();
    pick(pdf(PAPER_MAX_BYTES + 1));
    expect(await dialog.findByText(E.paper_too_large)).toBeTruthy();
    submit();
    await waitFor(() => expect(button(F.submit)).toBeTruthy());
    expect(sentOf(mockApi)).toEqual([]);
    expect(upload).not.toHaveBeenCalled();
  });

  it('without a file it asks for one', async () => {
    const dialog = await openAdd();
    submit();
    expect(await dialog.findByText(F.fileNeeded)).toBeTruthy();
    expect(sentOf(mockApi)).toEqual([]);
  });

  it('a file that breaks off leaves no half paper, and the form can be sent again', async () => {
    const dialog = await openAdd();
    upload.mockResolvedValueOnce({ error: new Error('cut') });
    type(F.kind, IDENTITY_KIND ?? '');
    pick(pdf());
    submit();
    expect(await dialog.findByText(F.uploadFailed)).toBeTruthy();
    expect(sentOf(mockApi)).toHaveLength(1);
    submit();
    await closed();
    expect(sentOf(mockApi).at(-1)?.path).toMatch(/\/papers$/);
  });
});
