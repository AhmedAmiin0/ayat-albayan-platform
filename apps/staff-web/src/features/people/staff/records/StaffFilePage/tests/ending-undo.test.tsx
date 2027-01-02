import { aStaffMember } from '@ab/shared/testing';
import type { StaffFile } from '@ab/shared';
import { fireEvent, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import {
  askedOf,
  button,
  dialogOf,
  fileTitle,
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

const G = t.hr.file.ending;
const S = t.hr.staff;
const LEFT: StaffFile = {
  ...aStaffMember().file(),
  ended_on: '2026-12-31',
  end_kind: 'term_over',
  version: 2,
};
const ENDED = new RegExp(G.ended.replace('{day}', '31 ديسمبر 2026'));

async function openLeft(scene: FileScene = {}) {
  const ending = { teacher_id: LEFT.teacher_id, profile_id: null, open: [] };
  const students = { item: 'students' as const, count: 4 };
  const store = openFile(mockApi, {
    file: LEFT,
    ending: { ...ending, open: [students] },
    ...scene,
  });
  await fileTitle(LEFT.name);
  return store;
}

describe('somebody whose work has ended', () => {
  it('the file says the day, the reason and what is still open', async () => {
    await openLeft();
    expect(screen.getByText(ENDED).textContent).toContain(S.endKinds.term_over);
    expect(await screen.findByText(G.stillOpen)).toBeTruthy();
    expect(screen.getByText(S.openItems.students)).toBeTruthy();
  });

  it('who may only read sees the day and the reason, and nothing more is asked', async () => {
    await openLeft({ keys: ['staff.read'] });
    expect(screen.getByText(ENDED)).toBeTruthy();
    expect(screen.queryByRole('button', { name: G.undo })).toBeNull();
    expect(askedOf(mockApi)).not.toContain(`GET /hr/staff/${LEFT.id}/ending`);
  });

  it('with nothing open the note is only the day and the way back', async () => {
    const ending = { teacher_id: null, profile_id: null, open: [] };
    await openLeft({ ending });
    await waitFor(() => expect(screen.queryByText(G.stillOpen)).toBeNull());
    expect(button(G.undo)).toBeTruthy();
  });

  it('a list that cannot be read says so and is tried again', async () => {
    const store = openFile(mockApi, { file: LEFT });
    let fails = true;
    mockApi.onRead(({ path }) => {
      if (!path.endsWith('/ending')) return store.file;
      return fails ? Promise.reject(new Error('down')) : store.ending;
    });
    expect(await screen.findByText(new RegExp(G.openError))).toBeTruthy();
    fails = false;
    fireEvent.click(button(t.common.retry));
    await waitFor(() => expect(screen.queryByText(new RegExp(G.openError))).toBeNull());
  });
});

describe('taking the end back', () => {
  it('asks first, then the person works again and can be ended again', async () => {
    const store = await openLeft();
    mockApi.onWrite(() => {
      store.file = { ...LEFT, ended_on: null, end_kind: null, version: 3 };
      return store.file;
    });
    fireEvent.click(button(G.undo));
    const dialog = dialogOf(G.undoTitle);
    expect(dialog.getByText(G.undoText)).toBeTruthy();
    expect(sentOf(mockApi)).toEqual([]);
    fireEvent.click(dialog.getByRole('button', { name: G.undo }));
    await waitFor(() => expect(screen.queryByText(ENDED)).toBeNull());
    expect(sentOf(mockApi)).toEqual([
      { method: 'DELETE', path: `/hr/staff/${LEFT.id}/end?version=2`, body: undefined },
    ]);
    expect(button(G.open)).toBeTruthy();
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
  });

  it('a failure is said in the dialog and the day stays', async () => {
    await openLeft();
    mockApi.onWrite(() => Promise.reject(new Error('down')));
    fireEvent.click(button(G.undo));
    const dialog = dialogOf(G.undoTitle);
    fireEvent.click(dialog.getByRole('button', { name: G.undo }));
    expect(await dialog.findByRole('alert')).toBeTruthy();
    expect(screen.getAllByText(ENDED)).toHaveLength(2);
  });
});
