import type { StaffPaper, StaffPapers } from '@ab/shared';
import { aPaper } from '@ab/shared/testing';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  button,
  dialogOf,
  fileTitle,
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

const P = t.hr.file.papers;
const S = t.hr.papers.states;
const idOf = (n: number) => `f2000000-0000-4000-8000-00000000000${String(n)}`;
const pastKeep = (paper: StaffPaper): StaffPaper => ({ ...paper, past_keep: true });

const HELD = aPaper().named(idOf(1)).titled('هوية 2031').build();
const OLD = pastKeep(aPaper().named(idOf(2)).titled('هوية 2020').ended('2020-05-18', 2409).build());
const NONE_MISSING = KINDS.map((kind) => ({ ...kind, missing: false }));

async function openPapers(papers: Partial<StaffPapers>) {
  const store = openFile(mockApi, {
    tab: 'papers',
    papers: { papers: [], kinds: NONE_MISSING, ...papers },
  });
  await fileTitle();
  await screen.findByRole('button', { name: P.add });
  return store;
}
const replaced = () => within(screen.getByRole('region', { name: P.replacedPast }));

describe('a paper whose keep time is over', () => {
  it('says so in its row, and only there', async () => {
    const past = pastKeep(aPaper().named(idOf(3)).titled('إقامة قديمة').build());
    await openPapers({ papers: [HELD, past] });
    const [held, over] = screen.getAllByRole('listitem').map((row) => within(row));
    expect(held?.queryByText(P.pastKeep)).toBeNull();
    expect(over?.getByText(P.pastKeep)).toBeTruthy();
    expect(over?.getByText(S.valid)).toBeTruthy();
    expect(screen.queryByRole('dialog')).toBeNull();
  });
});

describe('the replaced papers whose keep time is over', () => {
  it('stand after the others under a heading, to be opened or deleted, without a state', async () => {
    await openPapers({ papers: [HELD], replaced: [OLD] });
    const names = screen.getAllByRole('listitem').map((row) => row.textContent);
    expect(names).toHaveLength(2);
    expect(names[1]).toContain('هوية 2020');
    const list = replaced();
    expect(list.getByRole('heading', { level: 3, name: P.replacedPast })).toBeTruthy();
    expect(list.getAllByRole('button').map((b) => b.getAttribute('aria-label'))).toEqual([
      P.openOf.replace('{name}', 'هوية 2020'),
      P.deleteOf.replace('{name}', 'هوية 2020'),
    ]);
    expect(list.queryByText(S.ended)).toBeNull();
  });

  it('are deleted like any other, one by one and after a question', async () => {
    const store = await openPapers({ papers: [HELD], replaced: [OLD] });
    mockApi.onWrite(() => {
      store.papers = { ...store.papers, replaced: [] };
    });
    fireEvent.click(button(P.deleteOf.replace('{name}', 'هوية 2020')));
    expect(sentOf(mockApi)).toEqual([]);
    fireEvent.click(
      dialogOf(P.delete.title.replace('{name}', '\u2068هوية 2020\u2069')).getByRole('button', {
        name: P.delete.yes,
      }),
    );
    await waitFor(() => expect(screen.queryByText('هوية 2020')).toBeNull());
    expect(screen.queryByText(P.replacedPast)).toBeNull();
    expect(screen.getByText('هوية 2031')).toBeTruthy();
    const [sent] = sentOf(mockApi);
    expect(sent?.path).toContain(`/papers/${OLD.id}`);
  });

  it('are not among those a new paper may replace', async () => {
    await openPapers({ papers: [HELD], replaced: [OLD] });
    fireEvent.click(button(P.add));
    const dialog = dialogOf(P.add);
    fireEvent.change(dialog.getByLabelText(new RegExp(`^${P.form.kind}`)), {
      target: { value: HELD.kind.id },
    });
    expect(dialog.getByRole('radio', { name: /هوية 2031/ })).toBeTruthy();
    expect(dialog.queryByRole('radio', { name: /هوية 2020/ })).toBeNull();
  });

  it('alone they leave the file without papers, and opening one is still written down', async () => {
    await openPapers({ replaced: [OLD] });
    expect(screen.getByText(P.empty)).toBeTruthy();
    expect(replaced().getByText('هوية 2020')).toBeTruthy();
    expect(screen.getByText(P.logged)).toBeTruthy();
  });

  it.each([{}, { replaced: [] }])('with none nothing is said of them: %j', async (none) => {
    await openPapers({ papers: [HELD], ...none });
    expect(screen.queryByText(P.replacedPast)).toBeNull();
    expect(screen.queryByRole('heading', { level: 3 })).toBeNull();
  });
});
