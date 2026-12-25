import { aContract, aStaffMember } from '@ab/shared/testing';
import { describe, expect, it, vi } from 'vitest';
import { callWith } from '../../../../core/http';
import { staffKeys as keys, staffRecordMutations } from '../..';

const ID = 'a1000000-0000-4000-8000-000000000001';
const DEPARTMENT = {
  id: ID,
  name: 'المبيعات',
  leader: null,
  position: 0,
  active: true,
  people: 0,
  faces: [],
};

type Writes = ReturnType<typeof staffRecordMutations>;
interface Case {
  write: (writes: Writes) => Promise<unknown>;
  answer: unknown;
  sent: { method: string; path: string; body: unknown };
}

const person = { own_name: 'منى خالد', job_title: 'مشرفة' };
const people = { people: [{ teacher_id: ID }] };
const contract = {
  kind: 'fixed' as const,
  paid_by: 'month' as const,
  from_day: '2026-01-04',
  until_day: '2027-01-03',
  trial_until: null,
  notice_days: 30,
  registered_no: null,
  registered_on: null,
};
const name = { name: 'المبيعات' };

const CASES: Record<string, Case> = {
  'a new person': {
    write: ({ create }) => create.mutationFn(person),
    answer: aStaffMember().file(),
    sent: { method: 'POST', path: '/hr/staff', body: person },
  },
  'the people who are there already': {
    write: ({ importPeople }) => importPeople.mutationFn(people),
    answer: { added: [ID], skipped: [] },
    sent: { method: 'POST', path: '/hr/staff/import', body: people },
  },
  'a contract': {
    write: ({ addContract }) => addContract.mutationFn({ id: ID, body: contract }),
    answer: aContract().build(),
    sent: { method: 'POST', path: `/hr/staff/${ID}/contracts`, body: contract },
  },
  'a department': {
    write: ({ addDepartment }) => addDepartment.mutationFn(name),
    answer: DEPARTMENT,
    sent: { method: 'POST', path: '/hr/departments', body: name },
  },
  'the new name of a department': {
    write: ({ editDepartment }) => editDepartment.mutationFn({ id: ID, patch: name }),
    answer: DEPARTMENT,
    sent: { method: 'PATCH', path: `/hr/departments/${ID}`, body: name },
  },
};

describe('what each write of the staff file sends', () => {
  it.each(Object.entries(CASES))('%s', async (_label, { write, answer, sent }) => {
    const request = vi.fn(async () => answer);
    await expect(write(staffRecordMutations(callWith({ request })))).resolves.toEqual(answer);
    expect(request).toHaveBeenCalledWith(expect.objectContaining(sent));
  });

  it('reads the lists of people again after each of them', () => {
    const writes = staffRecordMutations(callWith({ request: vi.fn() }));
    const { create, importPeople, addDepartment, editDepartment } = writes;
    for (const { staleKeys } of [create, importPeople, addDepartment, editDepartment]) {
      expect(staleKeys()).toEqual([keys.people(), keys.departments(), keys.me()]);
    }
  });
});
