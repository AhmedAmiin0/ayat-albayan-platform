import { describe, expect, it } from 'vitest';
import { aContract, aStaffMember } from '../../../../testing';
import {
  staffCandidateSchema,
  staffFileSchema,
  staffImportSchema,
  staffListQuerySchema,
  staffPageSchema,
  staffRowSchema,
} from '..';

const NOW = '2026-12-22T09:00:00.000Z';
const ID = 'e1111111-1111-4111-8111-111111111111';

describe('the staff list', () => {
  it('leaves out what the caller has no right to, and never sends it empty', () => {
    const row = aStaffMember().row();
    expect(staffRowSchema.parse(row)).toEqual(row);
    expect(row).not.toHaveProperty('papers');
    expect(row).not.toHaveProperty('away_today');
    expect(staffRowSchema.safeParse({ ...row, papers: null }).success).toBe(false);
    expect(staffRowSchema.safeParse({ ...row, away_today: null }).success).toBe(false);
  });

  it('says how the contract of today is paid, never how much', () => {
    const contract = aContract().paidBy('lesson').build();
    const row = aStaffMember().contracts(contract).row();
    expect(row.contract).toEqual({ kind: 'open', paid_by: 'lesson' });
    expect(staffRowSchema.parse(row)).toEqual(row);
    expect(aStaffMember().row().contract).toBeNull();
  });

  it('shows somebody with staff.papers alone no contract', () => {
    const row = aStaffMember().papers({ state: 'complete' }).papersOnly().row();
    expect(staffRowSchema.parse(row)).toEqual(row);
    expect(row).not.toHaveProperty('contract');
    const file = aStaffMember().papersOnly().file();
    expect(staffFileSchema.parse(file)).toEqual(file);
    expect(file).not.toHaveProperty('contracts');
  });

  it('drops pay and papers that slip into a row', () => {
    const row = aStaffMember().papers({ state: 'missing', count: 2 }).row();
    expect(staffRowSchema.parse({ ...row, salary: 4000, paper_items: [{ id: ID }] })).toEqual(row);
  });

  it('answers a page with its counts', () => {
    const page = {
      items: [aStaffMember().row()],
      next_cursor: null,
      counts: { working: 12, papers_ending: 2 },
      server_now: NOW,
    };
    expect(staffPageSchema.parse(page)).toEqual(page);
    const zero = { ...page, counts: { working: 12, papers_ending: null } };
    expect(staffPageSchema.safeParse(zero).success).toBe(false);
  });

  it('lists who works now unless asked otherwise', () => {
    expect(staffListQuerySchema.parse({})).toEqual({ state: 'working' });
    expect(staffListQuerySchema.parse({ q: ' هدى ', department: 'none' })).toMatchObject({
      q: 'هدى',
      department: 'none',
    });
    expect(staffListQuerySchema.safeParse({ department: 'quran' }).success).toBe(false);
    expect(staffListQuerySchema.safeParse({ papers: 'lost' }).success).toBe(false);
  });
});

describe('the file of one person', () => {
  it('says beside the leader who counts whether the person has one of their own', () => {
    const leader = { id: ID, name: 'سارة حسن', avatar_url: null };
    const ofDepartment = aStaffMember().ledBy(leader).file();
    expect(staffFileSchema.parse(ofDepartment)).toMatchObject({
      ...{ manager: leader, manager_id: null },
    });
    expect(aStaffMember().under(leader).file()).toMatchObject({ manager: leader, manager_id: ID });
    const { manager_id: _, ...without } = ofDepartment;
    expect(staffFileSchema.safeParse(without).success).toBe(false);
  });

  it('holds the contracts by their dates, without what they pay', () => {
    const contract = aContract().fixed('2026-01-04', '2027-01-03').endingIn(12).build();
    const file = aStaffMember().contracts(contract).file();
    const paid = { ...file, contracts: [{ ...contract, amount: 4000 }] };
    expect(staffFileSchema.parse(paid)).toEqual(file);
  });
});

describe('POST /hr/staff/import', () => {
  const people = (list: unknown[]) => staffImportSchema.safeParse({ people: list }).success;

  it('takes a teacher, a login or both, and never an empty person or list', () => {
    expect(
      people([{ teacher_id: ID }, { profile_id: ID }, { teacher_id: ID, profile_id: ID }]),
    ).toBe(true);
    expect(people([{}])).toBe(false);
    expect(people([])).toBe(false);
  });

  it('takes 200 people at a time', () => {
    const many = (n: number) => Array.from({ length: n }, () => ({ teacher_id: ID }));
    expect(people(many(200))).toBe(true);
    expect(people(many(201))).toBe(false);
  });
});

describe('somebody who has no file yet', () => {
  const person = {
    ...{ teacher_id: ID, profile_id: null, name: 'هدى سمير', avatar_url: null },
    ...{ role: 'teacher', active: true },
  };

  it('may come with the file without an account that has the same name', () => {
    const named = { ...person, same_name_file: { id: ID, name: 'هدى سمير' } };
    expect(staffCandidateSchema.parse(named)).toEqual(named);
    expect(staffCandidateSchema.parse(person)).toEqual(person);
    const nameless = { ...person, same_name_file: { id: ID } };
    expect(staffCandidateSchema.safeParse(nameless).success).toBe(false);
  });

  it('comes with the end of the number, never the whole of it, or with null for none', () => {
    for (const phone_tail of ['1234', null])
      expect(staffCandidateSchema.parse({ ...person, phone_tail })).toEqual({
        ...person,
        phone_tail,
      });
    for (const phone_tail of ['+966500000105', '05', ''])
      expect(staffCandidateSchema.safeParse({ ...person, phone_tail }).success).toBe(false);
  });
});
