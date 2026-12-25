import { aStaffMember } from '@ab/shared/testing';
import type { StaffFile } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall, type SeenCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
import {
  button,
  dialogOf,
  fileTitle,
  openFile,
  sentOf,
  type FileStore,
} from '@/features/people/staff/testing/file-host';
import { hangUp, tell } from '@/features/people/staff/testing/live';

vi.mock('@ab/web-kit/lib/http/supabase', async () => ({
  supabase: (await import('@/features/people/staff/testing/live')).supabase,
}));

const mockApi = mockCall({ strict: true });
vi.mock('@ab/web-kit/lib/http/api/api', async (orig) => ({
  ...(await orig<object>()),
  call: (request: unknown) => mockApi.call(request),
}));
vi.mock('@tanstack/react-router', async (orig) => ({
  ...(await orig<object>()),
  Link: (await import('@/features/people/staff/testing/fake-link')).FakeLink,
}));
afterEach(() => {
  mockApi.reset();
  hangUp();
});

const G = t.hr.file.ending;
const C = t.hr.file.changed;
const WORKING = aStaffMember().file();
const leftOn = (ended_on: string, version: number): StaffFile => ({
  ...{ ...WORKING, ended_on, version },
  end_kind: 'term_over',
});
const theirs = (day: string) =>
  `${G.ended.replace('{day}', day)} · ${t.hr.staff.endKinds.term_over}`;

const versionOf = ({ path, body }: SeenCall) =>
  body === undefined
    ? Number(new URL(path, 'http://x').searchParams.get('version'))
    : (body as { version: number }).version;
const versions = () => mockApi.writes().map(versionOf);

/** Takes a write only on the version it holds, as the server does. */
const refuseOld = (store: FileStore) =>
  mockApi.onWrite((request) =>
    versionOf(request) === store.file.version
      ? store.file
      : Promise.reject(new ApiError(409, { code: 'changed' })),
  );

async function openOn(file: StaffFile, { way, title }: { way: string; title: string }) {
  const store = openFile(mockApi, { file });
  refuseOld(store);
  await fileTitle(file.name);
  fireEvent.click(button(way));
  const dialog = dialogOf(title);
  /** Somebody else writes first, and the page hears of it under the open dialog. */
  const write = async (day: string, version: number) => {
    store.file = leftOn(day, version);
    await tell();
  };
  const press = (name: string) => fireEvent.click(dialog.getByRole('button', { name }));
  return { store, dialog, write, press };
}

async function openFilled() {
  const title = G.title.replace('{name}', WORKING.name);
  const opened = await openOn(WORKING, { way: G.open, title });
  const day = screen.getByLabelText(new RegExp(`^${G.lastDay}`));
  fireEvent.change(day, { target: { value: '2026-12-31' } });
  fireEvent.click(opened.dialog.getByRole('radio', { name: t.hr.staff.endKinds.resigned }));
  return { ...opened, words: C.end.replace('{button}', G.submit) };
}

describe('the page hears of another change under the open dialog', () => {
  it('ending: the first press is refused, and only the next one is sent over theirs', async () => {
    const { dialog, write, press, words } = await openFilled();
    await write('2027-02-28', 2);
    expect(await dialog.findByText(theirs('28 فبراير 2027'))).toBeTruthy();
    press(G.submit);
    expect(await dialog.findByText(words)).toBeTruthy();
    expect(versions()).toEqual([1]);
    press(G.submit);
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)[1]?.body).toMatchObject({ ended_on: '2026-12-31', version: 2 });
  });

  it('ending: one more change after the refusal is refused again', async () => {
    const { dialog, write, press, words } = await openFilled();
    await write('2027-02-28', 2);
    press(G.submit);
    await dialog.findByText(words);
    await write('2027-03-31', 3);
    await dialog.findByText(theirs('31 مارس 2027'));
    press(G.submit);
    await waitFor(() => expect(versions()).toEqual([1, 2]));
    expect(await dialog.findByText(words)).toBeTruthy();
  });

  it('ending: a send that got no answer is no refusal, so their change is still said', async () => {
    const { store, dialog, write, press, words } = await openFilled();
    mockApi.onWrite(() => Promise.reject(new ApiError(500, {})));
    press(G.submit);
    await dialog.findByText(t.common.noAnswer);
    refuseOld(store);
    await write('2027-02-28', 2);
    await dialog.findByText(theirs('28 فبراير 2027'));
    press(G.submit);
    expect(await dialog.findByText(words)).toBeTruthy();
  });

  it('taking back: the end that is taken is the one the dialog was opened on', async () => {
    const way = { way: G.undo, title: G.undoTitle };
    const { dialog, write, press } = await openOn(leftOn('2026-12-31', 2), way);
    await write('2027-02-28', 3);
    expect(await dialog.findByText(theirs('28 فبراير 2027'))).toBeTruthy();
    press(G.undo);
    expect(await dialog.findByText(C.undo.replace('{button}', G.undo))).toBeTruthy();
    expect(versions()).toEqual([2]);
    press(G.undo);
    await waitFor(() => expect(versions()).toEqual([2, 3]));
  });
});
