import { aPaper } from '@ab/shared/testing';
import type { StaffPaper } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { counted } from '@ab/core';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  button,
  CONTRACT,
  fileTitle,
  IDENTITY,
  KINDS,
  openFile,
  PERSON,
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
const S = t.hr.papers.states;
const idOf = (n: number) => `f2000000-0000-4000-8000-00000000000${String(n)}`;

async function openPapers(papers: StaffPaper[], scene: FileScene = {}) {
  const store = openFile(mockApi, { tab: 'papers', papers: { papers, kinds: KINDS }, ...scene });
  await fileTitle();
  await screen.findByRole('button', { name: P.add });
  return store;
}
const row = (name: string) => {
  const item = screen.getAllByRole('listitem').find((li) => within(li).queryByText(name));
  if (item === undefined) throw new Error(`no row ${name}`);
  return within(item);
};

describe('the papers of a file', () => {
  it('each says its last day and its state in words', async () => {
    await openPapers([
      IDENTITY,
      aPaper().named(idOf(2)).titled('شهادة دورة').build(),
      aPaper().named(idOf(3)).titled('إقامة قديمة').ended('2026-11-01', 54).build(),
    ]);
    expect(row('الهوية').getByText(P.lastDay.replace('{day}', '20 يناير 2027'))).toBeTruthy();
    expect(row('الهوية').getByText(counted(P.daysLeft, 15))).toBeTruthy();
    expect(row('شهادة دورة').getByText(S.valid)).toBeTruthy();
    expect(row('شهادة دورة').getByText(`الهوية · ${P.noLastDay}`)).toBeTruthy();
    expect(row('إقامة قديمة').getByText(S.ended)).toBeTruthy();
  });

  it('the paper of a contract has the contract’s last day', async () => {
    await openPapers([aPaper().forContract(CONTRACT).build()]);
    const contract = row(KINDS[0]?.name_ar ?? '');
    expect(contract.getByText(P.lastDay.replace('{day}', '3 يناير 2027'))).toBeTruthy();
    expect(contract.getByText(counted(P.daysLeft, 12))).toBeTruthy();
  });

  it('on its last day it says so', async () => {
    await openPapers([aPaper().until('2026-12-22', 0).build()]);
    expect(row('الهوية').getByText(P.endsToday)).toBeTruthy();
  });

  it('one that waits comes first, with the day the person wrote and a way to accept', async () => {
    const waiting = aPaper().named(idOf(4)).titled('هوية جديدة');
    await openPapers([IDENTITY, waiting.until('2031-05-18', 0).waiting().build()]);
    const [first] = screen.getAllByRole('listitem');
    const top = within(first as HTMLElement);
    expect(top.getByText('هوية جديدة')).toBeTruthy();
    expect(top.getByText(S.waiting)).toBeTruthy();
    expect(top.getByText(new RegExp(P.written.replace('{day}', '18 مايو 2031')))).toBeTruthy();
    expect(
      top.getByRole('button', { name: P.reviewOf.replace('{name}', 'هوية جديدة') }),
    ).toBeTruthy();
  });

  it('a needed one that is not there has its own line and its own way in', async () => {
    await openPapers([IDENTITY]);
    const name = KINDS[2]?.name_ar ?? '';
    expect(row(name).getByText(P.missing)).toBeTruthy();
    expect(
      row(name).getByRole('button', { name: P.addMissing.replace('{name}', name) }),
    ).toBeTruthy();
  });

  it('that of a contract stands without a way in for whoever may not see the contract', async () => {
    const { contracts: _, ...file } = PERSON;
    const kinds = KINDS.map((kind) => ({ ...kind, missing: true }));
    await openPapers([], { file, papers: { papers: [], kinds } });
    expect(row(KINDS[0]?.name_ar ?? '').getByText(P.missing)).toBeTruthy();
    expect(row(KINDS[0]?.name_ar ?? '').queryByRole('button')).toBeNull();
    expect(row('الهوية').getByRole('button')).toBeTruthy();
  });

  it('without any it says so and what adding one gives', async () => {
    const kinds = KINDS.map((kind) => ({ ...kind, missing: false }));
    await openPapers([], { papers: { papers: [], kinds } });
    expect(screen.getByText(P.empty)).toBeTruthy();
    expect(screen.getByText(P.emptyHint)).toBeTruthy();
    expect(screen.queryByText(P.logged)).toBeNull();
  });

  it('says that every opening is written down', async () => {
    await openPapers([IDENTITY]);
    expect(screen.getByText(P.logged)).toBeTruthy();
  });

  it('a failed read says so and is tried again, and the contract beside it stays', async () => {
    const store = openFile(mockApi, { tab: 'papers' });
    const path = `/hr/staff/${store.file.id}/papers`;
    let fails = true;
    mockApi.onRead((request) => {
      if (request.path !== path) return store.file;
      return fails ? Promise.reject(new Error('down')) : store.papers;
    });
    expect(await screen.findByText(new RegExp(P.loadError))).toBeTruthy();
    expect(screen.getByRole('region', { name: t.hr.file.tabs.contract })).toBeTruthy();
    fails = false;
    fireEvent.click(button(t.common.retry));
    await waitFor(() => expect(screen.getByText('الهوية')).toBeTruthy());
  });
});
