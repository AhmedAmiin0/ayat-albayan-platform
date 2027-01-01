import { NotFoundException } from '@nestjs/common';
import { describe, expect, it } from 'vitest';
import { fakeDb } from '@/common/db/testing/fake-db';
import { StudentReadsRepo } from '@/modules/people/students/reads/student-reads.repo';
import {
  family,
  listRow,
  siblingRef,
  studentRow,
} from '@/modules/people/students/testing/students.rows';

const ROW = { ...listRow('s1'), teacher: { display_name_ar: 'أبرار' } };

describe('students queries (R-STU-01, R-NFR-08)', () => {
  it('phone search finds the family’s students by any of its numbers (main or second), in any format', async () => {
    const phones = [{ guardian_id: 'g1' }, { guardian_id: 'g2' }, { guardian_id: 'g1' }];
    const { db, argsOf } = fakeDb({
      guardian_phones: [{ data: phones }],
      v_student_list: [{ data: [ROW], count: 1 }],
      students: [{ data: [] }],
    });
    const page = await new StudentReadsRepo(db).page({
      search: '0501234567',
      page: 1,
      pageSize: 20,
    });
    expect(argsOf('guardian_phones', 'ilike')).toEqual(['phone_e164', '%501234567%']);
    expect(argsOf('v_student_list', 'or')).toEqual([
      'guardian_id.in.(g1,g2),code.ilike.*501234567*',
    ]);
    expect(page.items[0]).toMatchObject({ guardian_phone: '+966501234567', teacher_name: 'أبرار' });
    expect(page.total).toBe(1);
  });

  it('partial Arabic digits: the guardian phone or the code («٠١٨٣» finds AB-0183)', async () => {
    const { db, argsOf } = fakeDb({
      guardian_phones: [{ data: [] }],
      v_student_list: [{ data: [], count: 0 }],
    });
    await new StudentReadsRepo(db).page({ search: '٠١٨٣', page: 1, pageSize: 20 });
    expect(argsOf('guardian_phones', 'ilike')).toEqual(['phone_e164', '%183%']);
    expect(argsOf('v_student_list', 'or')).toEqual(['code.ilike.*183*']);
  });

  it('name search uses the normalised name or the code', async () => {
    const { db, argsOf } = fakeDb({ v_student_list: [{ data: [], count: 0 }] });
    await new StudentReadsRepo(db).page({ search: 'سهيلة', page: 2, pageSize: 10 });
    expect(argsOf('v_student_list', 'or')).toEqual([
      'name_normalized.ilike.*سهيله*,code.ilike.*سهيلة*',
    ]);
    expect(argsOf('v_student_list', 'range')).toEqual([10, 19]);
  });

  it('filters go to v_student_list next to the search (no N+1)', async () => {
    const { db, calls } = fakeDb({ v_student_list: [{ data: [], count: 0 }] });
    await new StudentReadsRepo(db).page({
      search: 'سهيلة',
      page: 1,
      pageSize: 20,
      status: ['active'],
      teacher: 'none',
      package: 'low',
    });
    const on = calls.filter((c) => c.table === 'v_student_list').map((c) => [c.method, ...c.args]);
    expect(on).toEqual(
      expect.arrayContaining([
        ['in', 'status', ['active']],
        ['is', 'teacher_id', null],
        ['eq', 'low_balance', true],
      ]),
    );
    expect(calls.filter((c) => c.method === 'select')).toHaveLength(1);
  });

  it('status counts: one head count per status, under the other filters', async () => {
    const counts = [12, 3, 2, 7, 1, 4, 0, 5].map((count) => ({ count }));
    const { db, calls } = fakeDb({ v_student_list: counts });
    const T = '11111111-1111-4111-8111-111111111111';
    await expect(
      new StudentReadsRepo(db).countByStatus({ teacher: T, status: ['trial'] }),
    ).resolves.toEqual({
      new: 12,
      trial: 3,
      pending_subscription: 2,
      active: 7,
      pending_renewal: 1,
      expired: 4,
      paused: 0,
      churned: 5,
    });
    expect(calls.filter((c) => c.method === 'eq' && c.args[0] === 'teacher_id')).toHaveLength(8);
    expect(calls.some((c) => c.method === 'in')).toBe(false);
  });

  it('profile: 404 when missing', async () => {
    const { db } = fakeDb({ students: [{ data: null }] });
    await expect(new StudentReadsRepo(db).profile('nope', false)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('profile: adds the effective meeting link and siblings (R-STU-05)', async () => {
    const guardian = { ...family, students: [siblingRef('s1'), siblingRef('s2')] };
    const link = 'https://meet.google.com/x';
    const teacher = {
      id: 't1',
      display_name_ar: 'أبرار',
      display_name_en: null,
      meeting_link: link,
    };
    const row = { ...studentRow('s1'), guardian, teacher: { ...teacher, meeting_mode: null } };
    const { db, argsOf } = fakeDb({ students: [{ data: row }] });
    const p = await new StudentReadsRepo(db).profile('s1', false);
    expect(p.meeting_link).toBe(link);
    expect(p.siblings.map((s) => s.id)).toEqual(['s2']);
    expect(String(argsOf('students', 'select')?.[0])).toContain('meeting_link, meeting_mode)');
  });

  it('profile: the family numbers ride on the guardian (main and second, for the admin page)', async () => {
    const phones = [
      { phone_e164: '+966501234567', is_primary: true },
      { phone_e164: '+966552220000', is_primary: false },
    ];
    const guardian = { ...family, students: [siblingRef('s1')], phones };
    const { db, argsOf } = fakeDb({
      students: [{ data: { ...studentRow('s1'), guardian, teacher: null } }],
    });
    expect((await new StudentReadsRepo(db).profile('s1', false)).guardian.phones).toEqual(phones);
    expect(String(argsOf('students', 'select')?.[0])).toContain(
      'phones:guardian_phones(phone_e164, is_primary)',
    );
    // A student's own number is not one of the family's numbers.
    expect(argsOf('students', 'is')).toEqual(['guardian.phones.student_id', null]);
  });
});
