import { aStaffMember } from '@ab/shared/testing';
import type { StaffFile } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import {
  button,
  dialogOf,
  fileTitle,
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

const F = t.hr.file;
const G = F.ending;
const S = t.hr.staff.endKinds;
const TEACHER = aStaffMember().file();
const END = `/hr/staff/${TEACHER.id}/end`;
const leftOn = (ended_on: string, version: number): StaffFile => ({
  ...{ ...TEACHER, ended_on, version },
  end_kind: 'term_over',
});
const changed = () => Promise.reject(new ApiError(409, { code: 'changed' }));
const textOf = (day: string) => `${G.ended.replace('{day}', day)} · ${S.term_over}`;

/** Presses the way in, then the button of the same name or another one in the dialog. */
async function openOn(file: StaffFile, { way, title }: { way: string; title: string }) {
  const store = openFile(mockApi, { file });
  await fileTitle(file.name);
  fireEvent.click(button(way));
  return { store, dialog: dialogOf(title) };
}

const ENDING = { way: G.open, title: G.title.replace('{name}', TEACHER.name) };
async function openFilled() {
  const opened = await openOn(TEACHER, ENDING);
  fireEvent.change(screen.getByLabelText(new RegExp(`^${G.lastDay}`)), {
    target: { value: '2026-12-31' },
  });
  fireEvent.click(opened.dialog.getByRole('radio', { name: S.resigned }));
  return opened;
}

describe('somebody else was first', () => {
  it('ending: their day stands in the dialog before it is sent over it', async () => {
    const { store, dialog } = await openFilled();
    expect(dialog.queryByText(new RegExp(S.term_over), { selector: 'p' })).toBeNull();
    store.file = leftOn('2027-01-31', 2);
    mockApi.onWrite(changed);
    fireEvent.click(button(G.submit));
    expect(await dialog.findByText(textOf('31 يناير 2027'))).toBeTruthy();
    const words = dialog.getByText(F.changed.end.replace('{button}', G.submit));
    expect(words.textContent).toContain(`«${G.submit}»`);
    fireEvent.click(button(G.submit));
    await waitFor(() => expect(sentOf(mockApi)).toHaveLength(2));
    expect(sentOf(mockApi)[1]?.body).toMatchObject({ ended_on: '2026-12-31', version: 2 });
  });

  it('the own end is not shown there as theirs while the page is read again', async () => {
    const { store } = await openFilled();
    mockApi.onWrite(() => {
      store.file = leftOn('2026-12-31', 2);
      mockApi.answer('GET', `/hr/staff/${TEACHER.id}/ending`, new Promise(() => undefined));
      return store.file;
    });
    fireEvent.click(button(G.submit));
    expect(await screen.findAllByText(textOf('31 ديسمبر 2026'))).toHaveLength(1);
    expect(screen.getByRole('dialog', { name: ENDING.title })).toBeTruthy();
  });

  it('taking back: names the end it takes, sends its version, and says when it is another', async () => {
    const way = { way: G.undo, title: G.undoTitle };
    const { store, dialog } = await openOn(leftOn('2026-12-31', 2), way);
    expect(dialog.getByText(textOf('31 ديسمبر 2026'))).toBeTruthy();
    store.file = leftOn('2027-01-31', 3);
    mockApi.onWrite(changed);
    fireEvent.click(dialog.getByRole('button', { name: G.undo }));
    expect(await dialog.findByText(F.changed.undo.replace('{button}', G.undo))).toBeTruthy();
    expect(dialog.getByText(textOf('31 يناير 2027'))).toBeTruthy();
    fireEvent.click(dialog.getByRole('button', { name: G.undo }));
    await waitFor(() => expect(sentOf(mockApi)).toHaveLength(2));
    expect(sentOf(mockApi).map(({ path }) => path)).toEqual([
      `${END}?version=2`,
      `${END}?version=3`,
    ]);
  });
});
