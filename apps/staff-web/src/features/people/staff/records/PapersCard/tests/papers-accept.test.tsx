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
const NAME = 'هوية جديدة';
const SENT = aPaper()
  .named('f2000000-0000-4000-8000-000000000004')
  .titled(NAME)
  .until('2031-05-18', 0)
  .waiting()
  .build();
const OLD = aPaper().ended('2026-12-01', 21).build();
const day = () => screen.getByLabelText<HTMLInputElement>(new RegExp(`^${P.form.lastDay}`));
const accept = () => fireEvent.click(button(P.accept.submit));
const closed = () => waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());

async function review(...others: StaffPaper[]) {
  const papers = { papers: [SENT, ...others], kinds: KINDS };
  const store = openFile(mockApi, { tab: 'papers', papers });
  mockApi.onWrite(() => {
    store.papers = { ...papers, papers: [{ ...SENT, state: 'valid', days_left: 1600 }] };
    return store.papers.papers[0];
  });
  await fileTitle();
  const opener = await screen.findByRole('button', { name: P.reviewOf.replace('{name}', NAME) });
  opener.focus();
  fireEvent.click(opener);
  return dialogOf(P.accept.title.replace('{name}', `\u2068${NAME}\u2069`));
}

describe('accepting what somebody sent', () => {
  it('starts from the day they wrote, and takes the place of the one that ended', async () => {
    const dialog = await review(OLD);
    expect(day().value).toBe('2031-05-18');
    expect(dialog.getByRole<HTMLInputElement>('radio', { name: /1 ديسمبر 2026/ }).checked).toBe(
      true,
    );
    accept();
    await closed();
    expect(sentOf(mockApi)).toEqual([
      {
        method: 'POST',
        path: `/hr/staff/${PERSON.id}/papers/${SENT.id}/accept`,
        body: { valid_until: '2031-05-18', replaces: OLD.id },
      },
    ]);
    const papers = screen.getByRole('region', { name: t.hr.file.tabs.papers });
    await waitFor(() => expect(document.activeElement).toBe(papers));
  });

  it('a corrected day goes instead, and an emptied one means that there is none', async () => {
    await review();
    fireEvent.change(day(), { target: { value: '' } });
    accept();
    await closed();
    expect(sentOf(mockApi)[0]?.body).toEqual({ valid_until: null, replaces: null });
  });

  it('beside one that still runs long nothing is replaced unless somebody says so', async () => {
    const dialog = await review(aPaper().build());
    const none = dialog.getByRole<HTMLInputElement>('radio', { name: P.form.replacesNone });
    expect(none.checked).toBe(true);
  });

  it('with none before it there is nothing to choose', async () => {
    const dialog = await review();
    expect(dialog.queryByRole('radio')).toBeNull();
  });

  it('the paper can be read from inside the review', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null);
    const dialog = await review();
    fireEvent.click(dialog.getByRole('button', { name: P.openOf.replace('{name}', NAME) }));
    await waitFor(() => expect(sentOf(mockApi)[0]?.path).toMatch(/\/open$/));
    vi.restoreAllMocks();
  });

  it('one that somebody else accepted a moment ago is said so', async () => {
    const dialog = await review();
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'paper_not_waiting' })));
    accept();
    expect(await dialog.findByText(t.hr.papers.errors.paper_not_waiting)).toBeTruthy();
  });
});
