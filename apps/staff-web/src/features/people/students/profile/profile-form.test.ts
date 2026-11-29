import { describe, expect, it } from 'vitest';
import { t } from '@ab/web-kit';
import { toProfileValues, toStudentPatch } from './profile-form';
import type { StudentProfile } from '@ab/shared';

const PROFILE = {
  id: 's1',
  name: 'سهيلة',
  program: 'quran',
  status: 'trial',
  teacher_id: null,
  tz: 'Asia/Riyadh',
  level: 'مبتدئ',
  memorized: null,
  goal: null,
  riwaya: 'حفص',
  meeting_link_override: null,
  notes: null,
} as StudentProfile;
const BASE = toProfileValues(PROFILE);

describe('profile form mapping (R-STU-05)', () => {
  it('nulls become empty inputs', () => {
    const v = toProfileValues(PROFILE);
    expect(v.teacher_id).toBe('');
    expect(v.memorized).toBe('');
    expect(v.riwaya).toBe('حفص');
  });

  it('round-trips the changed fields into a valid patch with empty inputs as null', () => {
    const r = toStudentPatch({ ...BASE, status: 'active', riwaya: ' ', memorized: 'جزء عم' }, BASE);
    expect(r).toEqual({
      ok: true,
      patch: { status: 'active', expected_status: 'trial', riwaya: null, memorized: 'جزء عم' },
    });
  });

  it('sends only what the admin changed, so a stale form keeps a dialog edit', () => {
    const stale = { ...BASE, name: 'اسم قديم', notes: 'ملاحظة جديدة' };
    const r = toStudentPatch(stale, { ...BASE, name: 'اسم قديم' });
    expect(r).toEqual({ ok: true, patch: { notes: 'ملاحظة جديدة' } });
  });

  it('an untouched form sends an empty patch', () => {
    expect(toStudentPatch(BASE, BASE)).toEqual({ ok: true, patch: {} });
  });

  it('a changed contact owner goes out alone', () => {
    const r = toStudentPatch({ ...BASE, contact_is_self: true }, BASE);
    expect(r).toEqual({ ok: true, patch: { contact_is_self: true } });
  });

  it('status goes out only when changed, with the loaded status as expected_status', () => {
    const same = toStudentPatch(toProfileValues(PROFILE), BASE);
    expect(same.ok && 'status' in same.patch).toBe(false);
    expect(same.ok && 'expected_status' in same.patch).toBe(false);
    const moved = toStudentPatch({ ...toProfileValues(PROFILE), status: 'paused' }, BASE);
    expect(moved).toEqual({ ok: true, patch: expect.objectContaining({ status: 'paused', expected_status: 'trial' }) });
  });

  it('«عمر الطالب» and «النوع» (research-forms 1): a number or null, the form’s age message', () => {
    const v = toProfileValues({ ...PROFILE, age: 9, gender: 'female' });
    expect(v).toMatchObject({ age: '9', gender: 'female' });
    expect(toStudentPatch(v, BASE)).toEqual({ ok: true, patch: { age: 9, gender: 'female' } });
    expect(toStudentPatch({ ...v, age: '', gender: '' }, v)).toEqual({ ok: true, patch: { age: null, gender: null } });
    expect(toStudentPatch({ ...v, age: '2' }, BASE)).toEqual({ ok: false, error: t.students.ageInvalid });
  });

  it('a bad meeting link names the field in Arabic', () => {
    const r = toStudentPatch({ ...toProfileValues(PROFILE), meeting_link_override: 'not a link' }, BASE);
    expect(r).toEqual({ ok: false, error: t.students.invalidField.replace('{field}', t.students.meetingLink) });
  });

  it('an unknown time zone or empty name is rejected', () => {
    expect(toStudentPatch({ ...toProfileValues(PROFILE), tz: 'Mars/Base' }, BASE).ok).toBe(false);
    expect(toStudentPatch({ ...toProfileValues(PROFILE), name: '  ' }, BASE)).toEqual({
      ok: false,
      error: t.students.invalidField.replace('{field}', t.students.name),
    });
  });
});
