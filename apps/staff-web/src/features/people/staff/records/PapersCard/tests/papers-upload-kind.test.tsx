import { aContract, aPaper, aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  button,
  CONTRACT,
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
const [CONTRACT_KIND, IDENTITY_KIND, IJAZAH] = KINDS.map(({ id }) => id);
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
  return dialogOf(t.hr.file.papers.add);
}

describe('what a paper takes the place of', () => {
  it('the one that ends soon is chosen for the same kind, and none for another', async () => {
    const dialog = await openAdd();
    type(F.kind, IDENTITY_KIND ?? '');
    const old = dialog.getByRole<HTMLInputElement>('radio', { name: /20 يناير 2027/ });
    expect(old.checked).toBe(true);
    type(F.kind, IJAZAH ?? '');
    expect(dialog.queryByRole('radio')).toBeNull();
    pickPdf();
    submit();
    await closed();
    expect(sentOf(mockApi).at(-1)?.body).toMatchObject({ kind_id: IJAZAH, replaces: null });
  });

  it('one that is sent and waits is not among them', async () => {
    const papers = { papers: [aPaper().waiting().build()], kinds: KINDS };
    const dialog = await openAdd({ papers });
    type(F.kind, IDENTITY_KIND ?? '');
    expect(dialog.queryByRole('radio')).toBeNull();
  });
});

describe('the paper of a contract', () => {
  it('belongs to a contract, whose last day is its own', async () => {
    const dialog = await openAdd();
    type(F.kind, CONTRACT_KIND ?? '');
    expect(dialog.queryByLabelText(new RegExp(`^${F.lastDay}`))).toBeNull();
    expect(dialog.getByText(F.contractHint)).toBeTruthy();
    pickPdf();
    submit();
    await closed();
    expect(sentOf(mockApi).at(-1)?.body).toMatchObject({
      contract_id: CONTRACT.id,
      valid_until: null,
    });
  });

  it('without a contract there is nothing to add it to yet', async () => {
    const file = aStaffMember().contracts().file();
    const dialog = await openAdd({ file });
    type(F.kind, CONTRACT_KIND ?? '');
    expect(dialog.getByText(F.contractNone)).toBeTruthy();
    pickPdf();
    submit();
    expect(await dialog.findByText(E.paper_contract_needed)).toBeTruthy();
    expect(sentOf(mockApi)).toEqual([]);
  });

  it('who may not see the contract is not offered its paper', async () => {
    const { contracts: _, ...file } = aStaffMember().contracts(aContract().build()).file();
    const dialog = await openAdd({ file });
    const values = dialog.getAllByRole<HTMLOptionElement>('option').map(({ value }) => value);
    expect(values).not.toContain(CONTRACT_KIND);
    expect(values).toContain(IDENTITY_KIND);
  });

  it('a missing one opens the form with its kind already chosen', async () => {
    const name = KINDS[2]?.name_ar ?? '';
    const dialog = await openAdd({}, t.hr.file.papers.addMissing.replace('{name}', name));
    const kind = dialog.getByRole<HTMLSelectElement>('combobox', { name: new RegExp(F.kind) });
    expect(kind.value).toBe(IJAZAH);
  });
});
