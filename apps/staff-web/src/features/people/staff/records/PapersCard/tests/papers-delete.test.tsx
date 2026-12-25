import { aPaper } from '@ab/shared/testing';
import type { StaffPaper } from '@ab/shared';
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
  PERSON,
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

const P = t.hr.file.papers;
const D = t.hr.papers.deleteDialog;
const NAME = 'الهوية';
const ONE = `/hr/staff/${PERSON.id}/papers/${IDENTITY.id}`;

async function askDelete(paper: StaffPaper = IDENTITY) {
  const store = openFile(mockApi, { tab: 'papers', papers: { papers: [paper], kinds: KINDS } });
  await fileTitle();
  const opener = await screen.findByRole('button', { name: P.deleteOf.replace('{name}', NAME) });
  opener.focus();
  fireEvent.click(opener);
  return { store, opener, dialog: dialogOf(P.delete.title.replace('{name}', NAME)) };
}

describe('deleting a paper', () => {
  it('says that it is gone for good, and nothing of a copy', async () => {
    const { dialog } = await askDelete();
    expect(dialog.getByText(D.gone)).toBeTruthy();
    expect(dialog.queryByText(D.copyStays)).toBeNull();
  });

  it('when a copy is on Google Drive it says that the copy stays', async () => {
    const { dialog } = await askDelete(aPaper().backedUp().build());
    expect(dialog.getByText(D.copyStays)).toBeTruthy();
    expect(dialog.queryByText(D.gone)).toBeNull();
  });

  it('only a yes deletes it; the line goes and the focus stays among the papers', async () => {
    const { store, dialog } = await askDelete();
    mockApi.onWrite(() => {
      store.papers = { ...store.papers, papers: [] };
      return undefined;
    });
    fireEvent.click(dialog.getByRole('button', { name: P.delete.yes }));
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)).toEqual([{ method: 'DELETE', path: `${ONE}?seen=accepted` }]);
    expect(screen.queryByText(NAME)).toBeNull();
    const papers = screen.getByRole('region', { name: t.hr.file.tabs.papers });
    await waitFor(() => expect(document.activeElement).toBe(papers));
  });

  it('one accepted meanwhile stays: the reason is said and the list read again', async () => {
    const waiting = aPaper().waiting().build();
    const { store, dialog } = await askDelete(waiting);
    mockApi.onWrite(() => {
      store.papers = { ...store.papers, papers: [IDENTITY] };
      return Promise.reject(new ApiError(409, { code: 'paper_not_waiting' }));
    });
    expect(screen.getByText(t.hr.papers.states.waiting)).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: P.delete.yes }));
    const alert = await dialog.findByRole('alert');
    expect(alert.textContent).toBe(t.hr.papers.errors.paper_not_waiting);
    expect(sentOf(mockApi)).toEqual([{ method: 'DELETE', path: `${ONE}?seen=waiting` }]);
    await waitFor(() => expect(screen.queryByText(t.hr.papers.states.waiting)).toBeNull());
    expect(screen.getByRole('dialog')).toBeTruthy();
  });

  it('cancel deletes nothing and gives the focus back', async () => {
    const { opener } = await askDelete();
    fireEvent.click(button(t.common.cancel));
    expect(sentOf(mockApi)).toEqual([]);
    expect(document.activeElement).toBe(opener);
  });

  it('a failure is said in the dialog, and the paper stays', async () => {
    const { dialog } = await askDelete();
    mockApi.onWrite(() => Promise.reject(new Error('down')));
    fireEvent.click(dialog.getByRole('button', { name: P.delete.yes }));
    expect(await dialog.findByRole('alert')).toBeTruthy();
    expect(screen.getAllByText(NAME).length).toBeGreaterThan(0);
  });
});
