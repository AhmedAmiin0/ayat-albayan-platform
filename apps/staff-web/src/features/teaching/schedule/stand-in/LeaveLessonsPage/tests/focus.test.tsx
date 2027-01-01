import { mockCall } from '@ab/testing/mock-call';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { t } from '@ab/web-kit';
import {
  cover,
  HALA,
  LAYAN,
  MARYAM,
  YUSUF,
} from '@/features/teaching/schedule/stand-in/testing/stand-in.fixtures';
import { refusal } from '@/test/leave-harness';
import { accept, buttonIn, LIST, openLeave, rowOf, saveButton } from './page.testing';

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/reporting/dashboard/link-mock')).Link,
  useBlocker: () => ({ status: 'idle' }),
}));

const W = t.hr.standIn.web;
const pathOf = (row: typeof YUSUF) => `/lessons/${row.lesson.id}/reschedule`;
const refuse = (row: typeof YUSUF, code: string) =>
  mockApi.answer('POST', pathOf(row), refusal(409, { code }));
const report = () => screen.getByRole('region', { name: W.title });
/** A browser drops the focus of the button that is switched off while the save runs. */
const save = () => {
  fireEvent.click(saveButton());
  expect(document.activeElement).toBe(document.body);
};

beforeEach(() => {
  mockApi.reset();
  for (const row of [YUSUF, MARYAM]) mockApi.answer('POST', pathOf(row), row.lesson);
});

describe('where the keyboard goes on after a save', () => {
  it('at the reason of the first refused row', async () => {
    openLeave(mockApi, [YUSUF, MARYAM]);
    refuse(YUSUF, 'gender_missing');
    refuse(MARYAM, 'gender_missing');
    const row = await rowOf(YUSUF);
    await accept(YUSUF, MARYAM);
    save();
    const reason = await within(row).findByRole('alert');
    await waitFor(() => expect(document.activeElement).toBe(reason));
  });

  it.each([
    ['every row is saved', []],
    ['the others still wait for a decision', [HALA]],
  ])('at the report when %s', async (_, left) => {
    openLeave(mockApi, [YUSUF, HALA]);
    await accept(YUSUF);
    mockApi.answer('GET', LIST, cover(...left));
    save();
    await waitFor(() => expect(document.activeElement).toBe(report()));
    expect(report().textContent).toContain('حُفظ');
  });

  it('at the report when somebody else decided meanwhile: it says so', async () => {
    openLeave(mockApi, [YUSUF]);
    refuse(YUSUF, 'invalid_transition');
    await accept(YUSUF);
    mockApi.answer('GET', LIST, cover());
    save();
    await waitFor(() => expect(document.activeElement).toBe(report()));
    expect(report().textContent).toContain(t.lessons.invalidTransition);
  });

  it('where the person went on meanwhile', async () => {
    openLeave(mockApi, [YUSUF, HALA]);
    refuse(YUSUF, 'gender_missing');
    const row = await rowOf(YUSUF);
    await accept(YUSUF);
    const next = buttonIn(await rowOf(HALA), W.pickTime);
    save();
    next.focus();
    await within(row).findByRole('alert');
    await waitFor(() => expect(saveButton()).toHaveProperty('disabled', false));
    expect(document.activeElement).toBe(next);
  });
});

describe('where the keyboard goes on after a sheet', () => {
  it('at the report when the lesson moved; the list keeps its place', async () => {
    const asked = LAYAN.lesson.pending_proposal?.id ?? '';
    mockApi.answer('POST', `/lesson-proposals/${asked}/approve`, LAYAN.lesson);
    openLeave(mockApi, [LAYAN, HALA]);
    const opener = buttonIn(await rowOf(LAYAN), W.answerAsked);
    const taken = vi.spyOn(report(), 'focus');
    opener.focus();
    fireEvent.click(opener);
    mockApi.answer('GET', LIST, cover(HALA));
    const sheet = within(screen.getByRole('dialog'));
    fireEvent.click(sheet.getByRole('button', { name: t.lessons.proposal.approve }));
    await waitFor(() => expect(document.activeElement).toBe(report()));
    expect(taken).toHaveBeenCalledExactlyOnceWith({ preventScroll: true });
  });

  it('at the button that opened it when nothing happened', async () => {
    openLeave(mockApi, [HALA]);
    mockApi.answer('GET', `/lessons/${HALA.lesson.id}/stand-ins`, { items: [] });
    const opener = buttonIn(await rowOf(HALA), W.pickTime);
    opener.focus();
    fireEvent.click(opener);
    fireEvent.keyDown(document.activeElement ?? document.body, { key: 'Escape' });
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(document.activeElement).toBe(opener);
  });
});
