import { describe, expect, it } from 'vitest';
import { fakeStaffFiles } from '@/modules/people/sign-in/accounts/staff-files.fakes';
import { FakeAudit } from '@/modules/people/sign-in/sign-in.fakes';
import { FakeAuth, FakeSubjects } from '@/modules/people/sign-in/sign-in.fakes.accounts';
import { familyEmail, Provisioner } from './provision';

const ADDRESS = familyEmail('t', 't-new');

const setup = () => {
  const subjects = new FakeSubjects();
  const auth = new FakeAuth();
  const audit = new FakeAudit().asPort();
  const provision = new Provisioner(subjects, auth, audit, fakeStaffFiles());
  return { subjects, auth, provision };
};

const newTeacher = (s: FakeSubjects) => {
  const t = s.teachers.find((x) => x.id === 't-new');
  if (!t) throw new Error('fixture');
  return { ...t, login: null };
};

describe('LoginMaker adopts only a login nobody else owns (review item 2)', () => {
  it('a teacher login of another record that took the address: refused, untouched', async () => {
    const { subjects, auth, provision } = setup();
    auth.users.push({ id: 'u-taken', email: ADDRESS, password: 'Owner-pass-1' });
    subjects.profiles.push({ id: 'u-taken', role: 'teacher', disabled: false, phone: null });
    subjects.teachers.push({
      id: 't-other',
      name: 'أخرى',
      tz: 'Asia/Riyadh',
      recordPhone: null,
      profileId: 'u-taken',
      active: true,
    });
    await expect(provision.teacher(newTeacher(subjects))).rejects.toThrow('a record');
    expect(auth.users.find((u) => u.id === 'u-taken')?.password).toBe('Owner-pass-1');
    expect(auth.revoked).toEqual([]);
    expect(newTeacher(subjects).profileId).toBeNull();
  });

  it('a left login with no profile: adopted with a fresh random password, sessions revoked', async () => {
    const { subjects, auth, provision } = setup();
    auth.users.push({ id: 'u-left', email: ADDRESS, password: 'Old-pass-1' });
    await expect(provision.teacher(newTeacher(subjects))).resolves.toBe('u-left');
    const password = auth.users.find((u) => u.id === 'u-left')?.password ?? '';
    expect(password).not.toBe('Old-pass-1');
    expect(password.length).toBeGreaterThanOrEqual(24);
    expect(auth.revoked).toEqual(['u-left']);
  });

  it('a left teacher profile no record links to: adopted', async () => {
    const { subjects, auth, provision } = setup();
    auth.users.push({ id: 'u-half', email: ADDRESS, password: null });
    subjects.profiles.push({ id: 'u-half', role: 'teacher', disabled: false, phone: null });
    await expect(provision.teacher(newTeacher(subjects))).resolves.toBe('u-half');
  });

  it('a user it made that another call linked meanwhile is kept, never removed', async () => {
    const { subjects, auth, provision } = setup();
    const child = subjects.students[0];
    if (!child) throw new Error('fixture');
    // A WhatsApp code adopted and linked the user this first password made, before its own link.
    subjects.link = ({ profileId }) => {
      child.profileId = profileId;
      return Promise.resolve(false);
    };
    await expect(provision.student(child, 'Child-pass-1')).resolves.toBeNull();
    expect(auth.users.map((u) => u.id)).toContain(child.profileId);
  });
});
