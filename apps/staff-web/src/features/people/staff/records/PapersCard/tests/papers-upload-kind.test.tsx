import { aPaper } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import {
  button,
  dialogOf,
  fileTitle,
  IDENTITY,
  KINDS,
  openFile,
  sentOf,
  type FileScene,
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
const OLD_DAY = /20 يناير 2027/;
const pickPdf = () =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${F.pick}`)), {
    target: { files: [new File(['x'], 'scan.pdf', { type: 'application/pdf' })] },
  });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
const submit = () => fireEvent.click(button(F.submit));
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

async function openAdd(scene: FileScene = {}, opener = t.hr.file.papers.add) {
  upload.mockReset().mockResolvedValue({ error: null });
  const store = openFile(mockApi, { tab: 'papers', ...scene });
  mockApi.onWrite(({ path }) => (path.endsWith('upload-url') ? SLOT : IDENTITY));
  await fileTitle(store.file.name);
  fireEvent.click(await screen.findByRole('button', { name: opener }));
  return { store, dialog: dialogOf(t.hr.file.papers.add) };
}

describe('what a paper takes the place of', () => {
  it('the one that ends soon is chosen for the same kind, and none for another', async () => {
    const { dialog } = await openAdd();
    type(F.kind, IDENTITY_KIND ?? '');
    const old = dialog.getByRole<HTMLInputElement>('radio', { name: OLD_DAY });
    expect(old.checked).toBe(true);
    fireEvent.click(dialog.getByRole('radio', { name: F.replacesNone }));
    type(F.kind, IJAZAH ?? '');
    expect(dialog.queryByRole('radio')).toBeNull();
    type(F.kind, IDENTITY_KIND ?? '');
    expect(dialog.getByRole<HTMLInputElement>('radio', { name: OLD_DAY }).checked).toBe(true);
    type(F.kind, IJAZAH ?? '');
    pickPdf();
    submit();
    await closed();
    expect(sentOf(mockApi).at(-1)?.body).toMatchObject({ kind_id: IJAZAH, replaces: null });
  });

  it('one that is sent and waits is not among them', async () => {
    const papers = { papers: [aPaper().waiting().build()], kinds: KINDS };
    const { dialog } = await openAdd({ papers });
    type(F.kind, IDENTITY_KIND ?? '');
    expect(dialog.queryByRole('radio')).toBeNull();
  });
});

describe('the kind of a new paper', () => {
  it('a missing one opens the form with its kind already chosen', async () => {
    const name = KINDS[2]?.name_ar ?? '';
    const { dialog } = await openAdd({}, t.hr.file.papers.addMissing.replace('{name}', name));
    const kind = dialog.getByRole<HTMLSelectElement>('combobox', { name: new RegExp(F.kind) });
    expect(kind.value).toBe(IJAZAH);
  });

  it('one that is switched off meanwhile leaves the choice, and what is shown is sent', async () => {
    const off = new ApiError(409, { code: 'paper_kind_off' });
    const kinds = KINDS.filter(({ id }) => id !== IDENTITY_KIND);
    const { dialog, store } = await openAdd();
    const kind = () =>
      dialog.getByRole<HTMLSelectElement>('combobox', { name: new RegExp(F.kind) });
    type(F.kind, IDENTITY_KIND ?? '');
    pickPdf();
    mockApi.onWrite(({ path }) => {
      store.papers = { papers: [], kinds };
      return path.endsWith('upload-url') ? SLOT : Promise.reject(off);
    });
    submit();
    expect(await dialog.findByText(E.paper_kind_off)).toBeTruthy();
    await waitFor(() => expect(kind().options).toHaveLength(kinds.length));
    expect(kind().value).toBe(IJAZAH);
    submit();
    await waitFor(() => expect(sentOf(mockApi)).toHaveLength(4));
    expect(sentOf(mockApi).at(-1)?.body).toMatchObject({ kind_id: IJAZAH });
  });
});
