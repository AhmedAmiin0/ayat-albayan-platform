import { describe, expect, it } from 'vitest';
import {
  staffContractCreateSchema,
  staffContractPatchSchema,
  staffCreateSchema,
  staffDepartmentCreateSchema,
  staffDepartmentPatchSchema,
  staffEndSchema,
  staffPatchSchema,
} from '..';

const ID = 'e1111111-1111-4111-8111-111111111111';
const messages = (result: { error?: { issues: { message: string }[] } | undefined }) =>
  result.error?.issues.map((issue) => issue.message) ?? [];

describe('POST /hr/staff', () => {
  const create = (body: object) => staffCreateSchema.safeParse(body);

  it('takes a linked person, or one with a name of their own', () => {
    expect(create({ teacher_id: ID }).success).toBe(true);
    expect(create({ profile_id: ID, job_title: ' محاسب ' }).data?.job_title).toBe('محاسب');
    expect(create({ own_name: 'هدى سمير', own_phone_e164: '+966500000101' }).success).toBe(true);
  });

  it('refuses a person without a name, and a second name beside a link', () => {
    expect(messages(create({ job_title: 'محاسب' }))).toEqual(['own_name_needed']);
    expect(messages(create({ teacher_id: ID, own_name: 'هدى' }))).toEqual(['own_name_linked']);
    expect(messages(create({ profile_id: ID, own_phone_e164: '+966500000101' }))).toEqual([
      'own_name_linked',
    ]);
  });
});

describe('PATCH /hr/staff/:id', () => {
  const patch = (body: object) => staffPatchSchema.safeParse(body);

  it('needs the version it read and a change', () => {
    expect(patch({ version: 3, department_id: null }).success).toBe(true);
    expect(messages(patch({ version: 3 }))).toEqual(['empty_update']);
    expect(patch({ job_title: 'محاسب' }).success).toBe(false);
  });

  it('says whether the person lives abroad, or takes the answer back', () => {
    const answers = [true, false, null].map((lives_abroad) => patch({ version: 1, lives_abroad }));
    expect(answers.map((answer) => answer.data?.lives_abroad)).toEqual([true, false, null]);
  });

  it('refuses a link together with a name of their own', () => {
    expect(messages(patch({ version: 1, teacher_id: ID, own_name: 'هدى' }))).toEqual([
      'own_name_linked',
    ]);
    expect(patch({ version: 1, teacher_id: ID, own_name: null }).success).toBe(true);
  });
});

describe('contracts', () => {
  const contract = {
    kind: 'open',
    paid_by: null,
    from_day: '2026-01-04',
    until_day: null,
    trial_until: null,
    notice_days: 30,
    registered_no: null,
    registered_on: null,
  };
  const create = (patch: object) => staffContractCreateSchema.safeParse({ ...contract, ...patch });

  it('a fixed one needs its last day; none ends before it starts', () => {
    expect(create({}).success).toBe(true);
    expect(messages(create({ kind: 'fixed' }))).toEqual(['until_day_required']);
    expect(create({ kind: 'fixed', until_day: '2026-01-04' }).success).toBe(true);
    expect(messages(create({ until_day: '2026-01-03' }))).toEqual(['end_before_start']);
  });

  it('refuses what its table would refuse: an early end of trial, a long number', () => {
    expect(create({ trial_until: '2026-01-04' }).success).toBe(true);
    expect(messages(create({ trial_until: '2026-01-03' }))).toEqual(['end_before_start']);
    expect(create({ registered_no: '7'.repeat(60) }).success).toBe(true);
    expect(create({ registered_no: '7'.repeat(61) }).success).toBe(false);
  });

  it('is paid by the lesson, by the month, or not said', () => {
    expect(
      [create({ paid_by: 'lesson' }), create({ paid_by: 'month' })].map((r) => r.success),
    ).toEqual([true, true]);
    expect(create({ paid_by: 'hour' }).success).toBe(false);
    expect(create({ kind: 'per_lesson' }).success).toBe(false);
  });

  it('a change names at least one field', () => {
    expect(staffContractPatchSchema.safeParse({ until_day: null }).success).toBe(true);
    expect(messages(staffContractPatchSchema.safeParse({}))).toEqual(['empty_update']);
  });
});

describe('departments and the end of work', () => {
  it('names a department in 1 to 60 characters', () => {
    expect(staffDepartmentCreateSchema.parse({ name: ' التدريس ' })).toEqual({ name: 'التدريس' });
    expect(staffDepartmentCreateSchema.safeParse({ name: 'ا'.repeat(61) }).success).toBe(false);
    expect(messages(staffDepartmentPatchSchema.safeParse({}))).toEqual(['empty_update']);
    expect(staffDepartmentPatchSchema.safeParse({ leader_id: null }).success).toBe(true);
  });

  it('ends the work with a day, a kind and the version', () => {
    const end = { ended_on: '2026-12-31', end_kind: 'resigned', version: 2 };
    expect(staffEndSchema.safeParse(end).success).toBe(true);
    expect(staffEndSchema.safeParse({ ...end, end_kind: 'fired' }).success).toBe(false);
  });
});
