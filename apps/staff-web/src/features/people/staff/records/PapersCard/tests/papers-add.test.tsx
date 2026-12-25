import type { StaffPapers } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  button,
  dialogOf,
  fileTitle,
  KINDS,
  openFile,
  PERSON,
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

const P = t.hr.file.papers;
const { contracts: _, ...PAPERS_ONLY } = PERSON;
const kindsOf = (key: string) => KINDS.filter((kind) => kind.key === key);
const noPapers = (key: string): StaffPapers => ({ papers: [], kinds: kindsOf(key) });

async function openPapers(scene: FileScene) {
  openFile(mockApi, { tab: 'papers', ...scene });
  await fileTitle();
  await screen.findByText(P.empty);
}
const addAny = () => screen.queryByRole('button', { name: P.add });

describe('the way to a new paper', () => {
  it('is there while the form has a kind to offer', async () => {
    await openPapers({ papers: noPapers('identity'), file: PAPERS_ONLY });
    expect(addAny()).toBeTruthy();
    expect(screen.getByText(P.emptyHint)).toBeTruthy();
  });

  it('is not when only the contract is left and this caller may not see contracts', async () => {
    await openPapers({ papers: noPapers('contract'), file: PAPERS_ONLY });
    expect(addAny()).toBeNull();
    expect(screen.queryByText(P.emptyHint)).toBeNull();
  });

  it('is not when every kind is switched off, whoever looks', async () => {
    await openPapers({ papers: { papers: [], kinds: [] } });
    expect(addAny()).toBeNull();
  });

  it('a form whose last kind is switched off meanwhile says so instead of nothing', async () => {
    const store = openFile(mockApi, { tab: 'papers', papers: noPapers('identity') });
    await fileTitle();
    fireEvent.click(await screen.findByRole('button', { name: P.add }));
    const dialog = dialogOf(P.add);
    const file = new File(['x'], 'scan.pdf', { type: 'application/pdf' });
    const pick = screen.getByLabelText(new RegExp(`^${P.form.pick}`));
    fireEvent.change(pick, { target: { files: [file] } });
    mockApi.onWrite(() => {
      store.papers = { papers: [], kinds: [] };
      return Promise.reject(new Error('down'));
    });
    fireEvent.click(button(P.form.submit));
    await waitFor(() => expect(dialog.queryAllByRole('option')).toHaveLength(0));
    const sent = sentOf(mockApi).length;
    fireEvent.click(button(P.form.submit));
    expect(await dialog.findByText(t.hr.papers.errors.paper_kind_off)).toBeTruthy();
    expect(sentOf(mockApi)).toHaveLength(sent);
  });
});
