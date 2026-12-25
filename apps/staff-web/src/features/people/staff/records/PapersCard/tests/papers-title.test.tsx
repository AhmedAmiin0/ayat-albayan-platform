import { aPaper } from '@ab/shared/testing';
import type { StaffPaper } from '@ab/shared';
import { fireEvent, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { button, fileTitle, KINDS, openFile } from '@/features/people/staff/testing/file-host';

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
/** Digits, then letters: an Arabic line around it would show it the other way round. */
const NUMBER = '2026/QW-7';
const ISOLATED = `\u2068${NUMBER}\u2069`;
const OLDER = aPaper().titled(NUMBER).ended('2026-12-01', 21).build();
const SENT = aPaper().named('f2000000-0000-4000-8000-000000000004').waiting().build();

async function openPapers(...papers: StaffPaper[]) {
  openFile(mockApi, { tab: 'papers', papers: { papers, kinds: KINDS } });
  await fileTitle();
  await screen.findByText(NUMBER);
}

describe('a paper whose title is a number with letters', () => {
  it('reads as it was written in its line', async () => {
    await openPapers(OLDER);
    expect(screen.getByText(NUMBER).tagName).toBe('BDI');
  });

  it('and in the question whether to delete it', async () => {
    await openPapers(OLDER);
    fireEvent.click(button(P.deleteOf.replace('{name}', NUMBER)));
    const title = P.delete.title.replace('{name}', ISOLATED);
    expect(screen.getByRole('dialog', { name: title })).toBeTruthy();
  });

  it('and among the papers a new one may take the place of', async () => {
    await openPapers(OLDER, SENT);
    fireEvent.click(button(P.reviewOf.replace('{name}', 'الهوية')));
    expect(screen.getByRole('radio', { name: new RegExp(ISOLATED) })).toBeTruthy();
  });
});
