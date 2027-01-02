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
const [CONTRACT_KIND, IDENTITY_KIND] = KINDS.map(({ id }) => id);
const pickPdf = () =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${F.pick}`)), {
    target: { files: [new File(['x'], 'scan.pdf', { type: 'application/pdf' })] },
  });
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${label}`)), { target: { value } });
const submit = () => fireEvent.click(button(F.submit));
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

async function openAdd(scene: FileScene = {}) {
  upload.mockReset().mockResolvedValue({ error: null });
  const store = openFile(mockApi, { tab: 'papers', ...scene });
  mockApi.onWrite(({ path }) => (path.endsWith('upload-url') ? SLOT : IDENTITY));
  await fileTitle(store.file.name);
  fireEvent.click(await screen.findByRole('button', { name: t.hr.file.papers.add }));
  return dialogOf(t.hr.file.papers.add);
}

describe('the paper of a contract', () => {
  const NEXT = aContract().named('f1000000-0000-4000-8000-000000000002');
  const next = NEXT.fixed('2027-01-04', '2028-01-03').build();
  const file = aStaffMember().contracts(next, CONTRACT).file();
  const signed = aPaper().forContract(CONTRACT).build();
  const openNext = async () => {
    const dialog = await openAdd({ file, papers: { papers: [signed], kinds: KINDS } });
    type(F.kind, CONTRACT_KIND ?? '');
    const radio = (name: string | RegExp) => dialog.getByRole<HTMLInputElement>('radio', { name });
    return { none: () => radio(F.replacesNone), old: () => radio(/3 يناير 2027/) };
  };

  it('does not take the place of another contract’s, only of its own that runs out', async () => {
    const { none, old } = await openNext();
    expect(none().checked).toBe(true);
    type(F.contract, CONTRACT.id);
    expect(old().checked).toBe(true);
    type(F.contract, next.id);
    expect(none().checked).toBe(true);
    pickPdf();
    submit();
    await closed();
    const body = { contract_id: next.id, replaces: null };
    expect(sentOf(mockApi).at(-1)?.body).toMatchObject(body);
  });

  it('what was chosen by hand stays when the contract is changed', async () => {
    const { none, old } = await openNext();
    type(F.contract, CONTRACT.id);
    fireEvent.click(none());
    type(F.contract, next.id);
    type(F.contract, CONTRACT.id);
    expect(none().checked).toBe(true);
    fireEvent.click(old());
    type(F.contract, next.id);
    pickPdf();
    submit();
    await closed();
    expect(sentOf(mockApi).at(-1)?.body).toMatchObject({ replaces: signed.id });
  });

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
});
