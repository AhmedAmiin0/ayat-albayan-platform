import { aStaffMember } from '@ab/shared/testing';
import type { Permission } from '@ab/catalog';
import type { StaffEnding } from '@ab/shared';
import { fireEvent, screen, waitFor, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { ApiError, t } from '@ab/web-kit';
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
const TEACHER = aStaffMember().file();
const OPEN: StaffEnding = {
  teacher_id: TEACHER.teacher_id,
  profile_id: TEACHER.profile_id,
  open: [
    { item: 'students', count: 3 },
    { item: 'lessons', count: 12 },
    { item: 'login', count: 1 },
    { item: 'papers', count: 2 },
    { item: 'leave', count: 1 },
    { item: 'pay', count: 1 },
  ],
};
const RIGHTS: Permission[] = ['staff.read', 'staff.write', 'staff.papers'];
const day = (value: string) =>
  fireEvent.change(screen.getByLabelText(new RegExp(`^${G.lastDay}`)), { target: { value } });
const submit = () => fireEvent.click(button(G.submit));

async function openEnd(scene: FileScene = {}) {
  const store = openFile(mockApi, { file: TEACHER, ending: OPEN, ...scene });
  await fileTitle(TEACHER.name);
  fireEvent.click(button(G.open));
  return { store, dialog: dialogOf(G.title.replace('{name}', TEACHER.name)) };
}
const linkTo = (name: string) =>
  within(screen.getByRole('dialog')).queryByRole('link', { name: new RegExp(name) });

describe('ending somebody’s work', () => {
  it('sends the day, the reason and the version, then the file says it', async () => {
    const { store } = await openEnd();
    mockApi.onWrite(() => {
      store.file = { ...TEACHER, ended_on: '2026-12-31', end_kind: 'resigned', version: 2 };
      return store.file;
    });
    day('2026-12-31');
    fireEvent.click(screen.getByRole('radio', { name: S.endKinds.resigned }));
    submit();
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull());
    expect(sentOf(mockApi)).toEqual([
      {
        method: 'POST',
        path: `/hr/staff/${TEACHER.id}/end`,
        body: { ended_on: '2026-12-31', end_kind: 'resigned', version: 1 },
      },
    ]);
    expect(
      await screen.findByText(new RegExp(G.ended.replace('{day}', '31 ديسمبر 2026'))),
    ).toBeTruthy();
    expect(screen.queryByRole('button', { name: G.open })).toBeNull();
    await waitFor(() => expect(document.activeElement).not.toBe(document.body));
  });

  it('a day and a reason are needed before anything is sent', async () => {
    const { dialog } = await openEnd();
    submit();
    await waitFor(() => expect(dialog.getAllByText(t.common.required)).toHaveLength(2));
    expect(sentOf(mockApi)).toEqual([]);
  });

  it('lists what is still open, each with its number and the way to it', async () => {
    const all = ['teachers.read', 'lessons.read', 'users.read', 'payouts.read'] as const;
    const { dialog } = await openEnd({ keys: [...RIGHTS, ...all] });
    expect(await dialog.findByText(G.stillOpenHint)).toBeTruthy();
    const teacher = `/admin/teachers/${String(OPEN.teacher_id)}`;
    const hrefs = S.openItems;
    expect(linkTo(`${hrefs.students}.*3`)?.getAttribute('href')).toBe(`${teacher}?tab=students`);
    expect(linkTo(`${hrefs.lessons}.*12`)?.getAttribute('href')).toBe(
      `/admin/schedule?teachers=${String(OPEN.teacher_id)}`,
    );
    expect(linkTo(hrefs.login)?.getAttribute('href')).toBe('/admin/users');
    expect(linkTo(hrefs.papers)?.getAttribute('href')).toBe(
      `/admin/staff/${TEACHER.id}?tab=papers`,
    );
    expect(linkTo(hrefs.leave)?.getAttribute('href')).toBe(`${teacher}?tab=timeoff`);
    expect(linkTo(hrefs.pay)?.getAttribute('href')).toBe('/admin/payouts');
  });

  it('what this person may not open is said without a link', async () => {
    const { dialog } = await openEnd({ keys: RIGHTS });
    expect(await dialog.findByText(S.openItems.students)).toBeTruthy();
    expect(linkTo(S.openItems.students)).toBeNull();
    expect(linkTo(S.openItems.papers)).toBeTruthy();
  });

  it('nothing open is said', async () => {
    const { dialog } = await openEnd({ ending: { ...OPEN, open: [] } });
    expect(await dialog.findByText(G.nothingOpen)).toBeTruthy();
  });

  it('a list that cannot be read is said, and the work can still be ended', async () => {
    const store = openFile(mockApi, { file: TEACHER });
    const down = () => Promise.reject(new Error('down'));
    mockApi.onRead(({ path }) => (path.endsWith('/ending') ? down() : store.file));
    await fileTitle(TEACHER.name);
    fireEvent.click(button(G.open));
    expect(await screen.findByText(new RegExp(G.openError))).toBeTruthy();
    expect(button(G.submit).hasAttribute('disabled')).toBe(false);
  });

  it('when somebody changed the file first, the day stays and the next try is on the new version', async () => {
    const { store, dialog } = await openEnd();
    store.file = { ...TEACHER, job_title: 'مشرفة', version: 5 };
    mockApi.onWrite(() => Promise.reject(new ApiError(409, { code: 'changed' })));
    day('2026-12-31');
    fireEvent.click(screen.getByRole('radio', { name: S.endKinds.other }));
    submit();
    expect(await dialog.findByText(/اضغط «أنهِ العمل» مرة أخرى/)).toBeTruthy();
    expect(dialog.getByDisplayValue('2026-12-31')).toBeTruthy();
    submit();
    await waitFor(() => expect(sentOf(mockApi)).toHaveLength(2));
    expect(sentOf(mockApi)[1]?.body).toMatchObject({ version: 5 });
  });

  it('who may only read has no such button, and what is open is not asked for', async () => {
    openFile(mockApi, { file: TEACHER, keys: ['staff.read'] });
    await fileTitle(TEACHER.name);
    expect(screen.queryByRole('button', { name: G.open })).toBeNull();
    expect(askedOf(mockApi)).not.toContain(`GET /hr/staff/${TEACHER.id}/ending`);
  });
});
