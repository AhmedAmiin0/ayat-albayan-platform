import { describe, expect, it } from 'vitest';
import type { Db } from '@/common/db/db.module';
import { fakeDb } from '@/common/db/testing/fake-db';
import { seatsLeftOut } from '@/common/db/testing/seats-left-out';
import { TrialDateRepo } from '@/modules/teaching/booking';
import { SalesStudentRepo } from './sales-student.repo';

const FROM = new Date('2026-10-27T10:00:00.000Z');
const TO = new Date('2026-11-10T10:00:00.000Z');
const queriesOf = (db: Db) => new SalesStudentRepo(db, new TrialDateRepo(db));
const SECRET = /meeting|link|subscription|price|amount/;

describe('SalesStudentQueries «الجدول» (whitelisted selects)', () => {
  it('upcoming: the student\'s open lessons in [from, to), by start, at most `limit`; no link or money column', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    await queriesOf(f.db).upcoming('s1', { from: FROM, to: TO, limit: 20 });
    expect(f.argsOf('lessons', 'eq')).toEqual(['own.student_id', 's1']);
    expect(f.argsOf('lessons', 'gte')).toEqual(['starts_at', FROM.toISOString()]);
    expect(f.argsOf('lessons', 'lt')).toEqual(['starts_at', TO.toISOString()]);
    expect(f.argsOf('lessons', 'in')).toEqual(['status', ['scheduled', 'confirmed']]);
    expect(f.argsOf('lessons', 'order')).toEqual(['starts_at']);
    expect(f.argsOf('lessons', 'limit')).toEqual([20]);
    const select = String(f.argsOf('lessons', 'select')?.[0]);
    expect(select).not.toContain('*');
    expect(select).not.toMatch(SECRET);
  });

  it('rules: the student\'s active rules with both teacher names; no link, subscription or money column', async () => {
    const f = fakeDb({ schedule_rule_students: [{ data: [] }] });
    await queriesOf(f.db).rules('s1');
    const eqs = f.calls.filter((c) => c.method === 'eq').map((c) => c.args);
    expect(eqs).toEqual([['student_id', 's1'], ['rule.status', 'active']]);
    const select = String(f.argsOf('schedule_rule_students', 'select')?.[0]);
    expect(select).toContain('teachers(display_name_ar, display_name_en)');
    expect(select).not.toContain('*');
    expect(select).not.toMatch(SECRET);
  });

  it('pastLessons: before now, newest first; lessons of a group course are left out', async () => {
    const f = fakeDb({ lessons: [{ data: [] }] });
    await queriesOf(f.db).pastLessons('s1', FROM);
    expect(String(f.argsOf('lessons', 'select')?.[0])).toContain(
      'everybody:lesson_students(student_id, attendance, student:students(guardian_id))',
    );
    expect(f.argsOf('lessons', 'lt')).toEqual(['starts_at', FROM.toISOString()]);
    expect(f.argsOf('lessons', 'order')).toEqual(['starts_at', { ascending: false }]);
    expect(seatsLeftOut(f, 'lessons')).toBe(true);
  });

  it('student: its zone for «عند الطالب»', async () => {
    const f = fakeDb({ students: [{ data: null }] });
    await queriesOf(f.db).student('s1');
    expect(String(f.argsOf('students', 'select')?.[0])).toMatch(/^id, code, name, status, program, tz, /);
  });

  it('student: «العائلة» reads the guardian name and its students\' name / code / status only', async () => {
    const f = fakeDb({ students: [{ data: null }] });
    await queriesOf(f.db).student('s1');
    const select = String(f.argsOf('students', 'select')?.[0]);
    expect(select).toContain('contact_is_self');
    expect(select).toContain('guardians(phone_e164, name, students(id, code, name, status))');
    expect(select).not.toMatch(/notes|phones|\*/);
  });

  it('a database error becomes an error', async () => {
    const f = fakeDb({ lessons: [{ error: { message: 'boom' } }] });
    await expect(queriesOf(f.db).upcoming('s1', { from: FROM, to: TO, limit: 20 })).rejects.toThrow(/boom/);
  });
});
