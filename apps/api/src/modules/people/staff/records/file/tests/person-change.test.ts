import { describe, expect, it } from 'vitest';
import { personChange } from '@/modules/people/staff/records/file/person-change';
import { ID, person } from '@/modules/people/staff/records/tests/staff-records.rows';

const OWN = person({ phone_e164: null });
const TEACHER = person({ teacher_id: ID.teacher, profile_id: ID.login });

describe('what a change does to who the person is', () => {
  it('leaves the person as they are when it names neither a link nor a name', () => {
    expect(personChange(OWN, { job_title: 'محاسبة' })).toEqual({ link: null, fields: {} });
    expect(personChange(TEACHER, {})).toEqual({ link: null, fields: {} });
  });

  it('drops the own name and phone once the person is a teacher or a login', () => {
    const own = { own_name: null, own_phone_e164: null };
    const teacher = { teacher_id: ID.teacher, profile_id: null };
    expect(personChange(OWN, { teacher_id: ID.teacher })).toEqual({
      ...{ link: teacher, fields: { ...teacher, ...own } },
    });
    const login = { teacher_id: null, profile_id: ID.login };
    expect(personChange(OWN, { profile_id: ID.login })).toEqual({
      ...{ link: login, fields: { ...login, ...own } },
    });
  });

  it('names the person anew: one link sent alone does not keep the other', () => {
    const next = 'f5000000-0000-4000-8000-000000000002';
    expect(personChange(TEACHER, { teacher_id: next }).link).toEqual({
      ...{ teacher_id: next, profile_id: null },
    });
    expect(personChange(TEACHER, { profile_id: ID.login }).link).toEqual({
      ...{ teacher_id: null, profile_id: ID.login },
    });
  });

  it('needs a name of their own from somebody who is no longer linked', () => {
    const cut = { teacher_id: null, profile_id: null };
    expect(() => personChange(TEACHER, cut)).toThrow('own_name_needed');
    expect(personChange(TEACHER, { ...cut, own_name: 'هدى سمير' })).toEqual({
      ...{ link: null, fields: { ...cut, own_name: 'هدى سمير' } },
    });
    expect(() => personChange(OWN, { own_name: null })).toThrow('own_name_needed');
  });

  it('refuses a name or phone of their own for a teacher or a login', () => {
    for (const change of [{ own_name: 'اسم' }, { own_phone_e164: '+966500000102' }])
      expect(() => personChange(TEACHER, change)).toThrow('own_name_linked');
  });

  it('corrects the own name and phone of a person without a link', () => {
    const own = { own_name: 'اسم آخر', own_phone_e164: null };
    expect(personChange(OWN, own)).toEqual({ link: null, fields: own });
  });
});
