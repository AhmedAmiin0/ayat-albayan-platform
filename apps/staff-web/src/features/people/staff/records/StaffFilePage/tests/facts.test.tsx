import { aStaffMember } from '@ab/shared/testing';
import { fireEvent, screen, within } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { mockCall } from '@ab/testing/mock-call';
import { t } from '@ab/web-kit';
import { HUDA, TEACHING } from '@/features/people/staff/testing/people';
import { fileTitle, openFile, PERSON } from '@/features/people/staff/testing/file-host';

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
const N = t.hr.newPerson;
const fact = (label: string) =>
  screen.getByText(label, { selector: 'dt' }).nextElementSibling?.textContent;
const edit = () => screen.queryByRole('button', { name: t.common.edit });

describe('the head and the details of a file', () => {
  it('says what somebody does, where, and under whom', async () => {
    openFile(mockApi);
    await fileTitle();
    const under = F.under.replace('{name}', HUDA.name);
    expect(screen.getByText(`مبيعات · ${TEACHING.name} · ${under}`)).toBeTruthy();
    expect(fact(N.jobTitle)).toBe('مبيعات');
    expect(fact(N.department)).toBe(TEACHING.name);
    expect(fact(t.hr.list.columns.manager)).toBe(HUDA.name);
    expect(fact(N.workKind)).toBe(t.hr.staff.workKinds.employee);
    expect(fact(F.residence)).toBe(F.residences.inside);
    expect(fact(N.phone)).toContain('+966500000101');
  });

  it('what is not said is written as not said, and never left out', async () => {
    const file = { ...PERSON, job_title: null, department: null, manager: null, work_kind: null };
    openFile(mockApi, { file: { ...file, phone_e164: null, started_on: null } });
    await fileTitle();
    expect(fact(N.department)).toBe(t.hr.list.noDepartment);
    expect(fact(t.hr.list.columns.manager)).toBe(t.hr.list.noManager);
    for (const label of [N.jobTitle, N.workKind, N.startedOn, N.phone])
      expect(fact(label)).toBe(t.common.unset);
  });

  it('while nobody said where the person lives, the file asks, and the answer is one press away', async () => {
    openFile(mockApi, { file: { ...PERSON, lives_abroad: null } });
    await fileTitle();
    expect(screen.getByText(F.residenceAsk)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: F.residenceSet }));
    const dialog = screen.getByRole('dialog', {
      name: F.edit.title.replace('{name}', PERSON.name),
    });
    expect(within(dialog).getByRole('group', { name: F.residence })).toBeTruthy();
  });

  it('who may only read sees the question and has nothing to press', async () => {
    const file = { ...PERSON, lives_abroad: null };
    openFile(mockApi, { keys: ['staff.read', 'staff.papers'], file });
    await fileTitle();
    expect(edit()).toBeNull();
    expect(screen.queryByRole('button', { name: F.residenceSet })).toBeNull();
    expect(screen.queryByRole('button', { name: F.ending.open })).toBeNull();
    expect(fact(F.residence)).toBe(F.residences.unset);
  });

  it('a teacher’s file leads to their page only for who may open it', async () => {
    const file = aStaffMember().file();
    openFile(mockApi, { file, keys: ['staff.read', 'teachers.read'] });
    await fileTitle(HUDA.name);
    const link = screen.getByRole('link', { name: F.teacherPage });
    expect(link.getAttribute('href')).toBe(`/admin/teachers/${String(file.teacher_id)}`);
  });

  it('without teachers.read there is no such link', async () => {
    openFile(mockApi, { file: aStaffMember().file(), keys: ['staff.read'] });
    await fileTitle(HUDA.name);
    expect(screen.queryByRole('link', { name: F.teacherPage })).toBeNull();
  });
});
