import { describe, expect, it } from 'vitest';
import { aContract, aStaffMember } from '../../../../testing';
import {
  staffFileSchema,
  staffImportSchema,
  staffListQuerySchema,
  staffPageSchema,
  staffRowSchema,
} from '..';

const NOW = '2026-12-22T09:00:00.000Z';
const ID = 'e1111111-1111-4111-8111-111111111111';

describe('the staff list', () => {
  it('says nothing of papers and leave to a caller without those rights', () => {
    const row = aStaffMember().row();
    expect(staffRowSchema.parse(row)).toEqual(row);
    expect([row.papers, row.away_today]).toEqual([null, null]);
  });

  it('drops pay and papers that slip into a row', () => {
    const row = aStaffMember().papers({ state: 'missing', count: 2 }).row();
    expect(staffRowSchema.parse({ ...row, salary: 4000, paper_items: [{ id: ID }] })).toEqual(row);
  });

  it('answers a page with its counts', () => {
    const page = {
      items: [aStaffMember().row()],
      next_cursor: null,
      counts: { working: 12, papers_ending: 2, away_today: null },
      server_now: NOW,
    };
    expect(staffPageSchema.parse(page)).toEqual(page);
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
