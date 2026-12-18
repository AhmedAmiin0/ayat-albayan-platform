import { describe, expect, it } from 'vitest';
import {
  studentNameOrCodeFilter,
  studentPhoneOrCodeFilter,
  toListItem,
  toProfile,
  toStudentInsert,
  toStudentPatch,
  type StudentProfileRow,
} from './students.mapper';
import { family, studentRow } from '@/modules/people/students/testing/students.rows';

describe('students mapper', () => {
  it('insert: drops request-only keys, sets guardian, name_normalized, created_by (R-STU-01, R-STU-03)', () => {
    const dto = {
      name: 'سهيلة',
      tz: 'Asia/Riyadh',
      program: 'quran' as const,
      status: 'trial' as const,
      guardian: { name: 'ام جود', phone_e164: '+966501234567', tz: 'Asia/Riyadh' },
      force: true,
    };
    expect(toStudentInsert({ dto, guardianId: 'g1', actorId: 'u1' })).toEqual({
      name: 'سهيلة',
      tz: 'Asia/Riyadh',
      program: 'quran',
      status: 'trial',
      guardian_id: 'g1',
      name_normalized: 'سهيله',
      created_by: 'u1',
    });
  });

  it('patch: renormalises the name only when it changes', () => {
    expect(toStudentPatch({ level: 'جزء عم' })).toEqual({ level: 'جزء عم' });
    expect(toStudentPatch({ name: 'جودى' })).toEqual({ name: 'جودى', name_normalized: 'جودي' });
  });

  it('list item flattens guardian and teacher', () => {
    const row = {
      id: 's1',
      code: 'AB-0183',
      name: 'سهيلة',
      status: 'active' as const,
      program: 'quran' as const,
      tz: 'Asia/Riyadh',
      created_at: '2026-10-01T00:00:00Z',
      package_remaining: 2,
      has_weekly: true,
      is_test: false,
    };
    const out = toListItem({ ...row, guardian: { name: 'ام جود', phone_e164: '+966501234567' }, teacher: null });
    expect(out).toEqual({ ...row, guardian_name: 'ام جود', guardian_phone: '+966501234567', teacher_name: null });
  });

  describe('profile (R-STU-05)', () => {
    const MEET = 'https://meet.google.com/abc';
    const OWN = 'https://zoom.us/j/1';
    const sib = (id: string) => ({ id, code: `AB-${id}`, name: id, status: 'trial' as const });
    const teacher = {
      id: 't1',
      display_name_ar: 'أبرار',
      display_name_en: null,
      meeting_link: MEET,
      meeting_mode: null,
    };
    const base: StudentProfileRow = {
      ...studentRow('s1'),
      guardian: { ...family, students: [sib('s1'), sib('s2')] },
      teacher,
    };
    const inMode = (meeting_mode: string) => ({ ...base, teacher: { ...teacher, meeting_mode } });

    it("a static teacher keeps the teacher's Meet link, even with the academy default on", () => {
      const out = toProfile(inMode('static'), true);
      expect(out).toMatchObject({ meeting_link: MEET, platform_classroom: false });
    });

    it('a static teacher: the override wins; no teacher and no override is null', () => {
      const own = toProfile({ ...inMode('static'), meeting_link_override: OWN }, true);
      expect(own.meeting_link).toBe(OWN);
      expect(toProfile({ ...base, teacher: null }, false).meeting_link).toBeNull();
    });

    it('a classroom teacher shows no fixed link, not even the override (sentLinks)', () => {
      const out = toProfile({ ...inMode('platform'), meeting_link_override: OWN }, false);
      expect(out).toMatchObject({ meeting_link: null, platform_classroom: true });
    });

    it('no meeting mode, or no teacher, follows settings.meeting_link_auto', () => {
      expect(toProfile(base, true)).toMatchObject({ meeting_link: null, platform_classroom: true });
      const off = toProfile(base, false);
      expect(off).toMatchObject({ meeting_link: MEET, platform_classroom: false });
      expect(toProfile({ ...base, teacher: null }, true).platform_classroom).toBe(true);
    });

    it('siblings exclude the student itself (R-STU-04)', () => {
      expect(toProfile(base, false).siblings.map((s) => s.id)).toEqual(['s2']);
    });
  });

  it('name/code filter searches the normalised name and the code', () => {
    expect(studentNameOrCodeFilter('سهيلة')).toBe('name_normalized.ilike.*سهيله*,code.ilike.*سهيلة*');
    expect(studentNameOrCodeFilter('AB-0183')).toBe('name_normalized.ilike.*ab-0183*,code.ilike.*AB-0183*');
    expect(studentNameOrCodeFilter(' ')).toBeNull();
  });

  it('digit filter: the matching guardians or the code', () => {
    expect(studentPhoneOrCodeFilter(['g1', 'g2'], '56610')).toBe('guardian_id.in.(g1,g2),code.ilike.*56610*');
    expect(studentPhoneOrCodeFilter([], '183')).toBe('code.ilike.*183*');
  });
});
