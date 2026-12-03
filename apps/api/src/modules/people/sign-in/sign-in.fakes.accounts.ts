import type { LinkKind } from '@ab/shared';
import { ConflictException } from '@nestjs/common';
import type { GuardianRec, NewProfile, ProfileRec } from './sign-in.ports';
import type { FamilyLogin, StudentRec, SubjectStore, TeacherRec } from './sign-in.ports';

// Example people only (no real data): one family with an adult contact and a child, staff with
// phones.

export const PHONES = {
  guardian: '+966500000001',
  teacher: '+966500000002',
  admin: '+966500000003',
  newTeacher: '+966500000005',
  /** g1's second number and s1's own number (guardian_phones). */
  second: '+966500000006',
  student: '+966500000007',
  other: '+966500000009',
};

/** A teacher record as the fake keeps it (its login is read from `profiles`). */
type FakeTeacher = Omit<TeacherRec, 'login'> & { active: boolean };

const RIYADH = 'Asia/Riyadh';

export class FakeSubjects implements SubjectStore {
  guardians: GuardianRec[] = [{ id: 'g1', name: 'ولي الأمر', phone: PHONES.guardian, tz: 'Asia/Riyadh', profileId: null }];
  students: (StudentRec & { code: string })[] = [
    { id: 's1', code: 'AB-1234', name: 'الطالب', tz: 'Asia/Riyadh', profileId: null, guardianPhone: PHONES.guardian },
  ];
  /** «omar» has a login (p-teacher); t-new has none yet (docs/46 A2). */
  teachers: FakeTeacher[] = [
    { id: 't-omar', name: 'عمر', tz: RIYADH, recordPhone: PHONES.teacher, profileId: 'p-teacher' },
    { id: 't-new', name: 'المعلمة', tz: RIYADH, recordPhone: PHONES.newTeacher, profileId: null },
  ].map((t) => ({ ...t, active: true }));
  profiles: (ProfileRec & { username?: string | null; fullName?: string })[] = [
    { id: 'p-teacher', role: 'teacher', disabled: false, phone: PHONES.teacher, username: 'omar' },
    { id: 'p-admin', role: 'admin', disabled: false, phone: PHONES.admin },
  ];
  /** Second and students' own numbers (guardian_phones); main numbers come from `guardians`. */
  numbers: { phone: string; guardianId: string; studentId: string | null }[] = [
    { phone: PHONES.second, guardianId: 'g1', studentId: null },
    { phone: PHONES.student, guardianId: 'g1', studentId: 's1' },
  ];
  familyByPhone(phone: string): Promise<FamilyLogin | null> {
    const row = this.numbers.find((n) => n.phone === phone);
    const guardian = this.guardians.find((g) => g.phone === phone || g.id === row?.guardianId);
    const student = this.students.find((s) => s.id === row?.studentId);
    const login: FamilyLogin | null = student ? { kind: 'student', phone, rec: student } : null;
    const main: FamilyLogin | null = guardian ? { kind: 'guardian', phone, rec: guardian } : null;
    return Promise.resolve(login ?? main);
  }
  guardianByPhone(phone: string) {
    return Promise.resolve(this.guardians.find((g) => g.phone === phone) ?? null);
  }
  studentByCode(code: string) {
    return Promise.resolve(this.students.find((s) => s.code === code) ?? null);
  }
  profileById(id: string) {
    return Promise.resolve(this.profiles.find((p) => p.id === id) ?? null);
  }
  profileByUsername(username: string) {
    return Promise.resolve(this.profiles.find((p) => p.username === username) ?? null);
  }
  staffByPhone(phone: string) {
    const isStaff = (p: ProfileRec) => p.role !== 'guardian' && p.role !== 'student';
    return Promise.resolve(this.profiles.find((p) => p.phone === phone && isStaff(p)) ?? null);
  }
  teacherByPhone(phone: string): Promise<TeacherRec | null> {
    return Promise.resolve(this.teacherNow(phone));
  }
  private teacherNow(phone: string): TeacherRec | null {
    const own = this.profiles.find((p) => p.phone === phone && p.role === 'teacher');
    const active = this.teachers.filter((t) => t.active);
    const byLogin = own ? active.find((t) => t.profileId === own.id) : undefined;
    const hit = byLogin ?? active.find((t) => t.recordPhone === phone);
    if (!hit) return null;
    const { active: _active, ...rec } = hit;
    const p = this.profiles.find((x) => x.id === hit.profileId);
    const login = p ? { id: p.id, role: p.role, disabled: p.disabled, phone: p.phone } : null;
    return { ...rec, login };
  }
  profileByPhone(phone: string) {
    return Promise.resolve(this.profiles.find((p) => p.phone === phone) ?? null);
  }
  insertProfile(row: NewProfile): Promise<void> {
    const taken = row.phone && this.profiles.some((p) => p.phone === row.phone);
    if (taken) return Promise.reject(new ConflictException({ code: 'phone_belongs_to_staff' }));
    const { id, role, phone, fullName } = row;
    this.profiles.push({ id, role, disabled: false, phone, fullName });
    return Promise.resolve();
  }
  isLinked(profileId: string): Promise<boolean> {
    const lists = [this.guardians, this.students, this.teachers];
    return Promise.resolve(lists.some((list) => list.some((r) => r.profileId === profileId)));
  }
  link(input: { kind: LinkKind; recordId: string; profileId: string }): Promise<boolean> {
    const lists: Record<LinkKind, { id: string; profileId: string | null }[]> = {
      guardian: this.guardians,
      student: this.students,
      teacher: this.teachers,
    };
    const list = lists[input.kind];
    const rec = list.find((r) => r.id === input.recordId);
    if (!rec || rec.profileId) return Promise.resolve(false);
    rec.profileId = input.profileId;
    return Promise.resolve(true);
  }
}
