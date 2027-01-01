import { describe, expect, it, vi } from 'vitest';
import type { AuditService } from '@/common/audit/audit.service';
import { fakeDb, type FakeResult } from '@/common/db/testing/fake-db';
import { GuardiansService } from '@/modules/people/guardians/guardians.service';
import type { TeacherFit } from '@/modules/people/teachers/fit';
import {
  aFit,
  aFitNobodyChose,
  aManForAGirl,
  aStudentFile,
  MAN,
  REFUSED,
  WOMAN,
} from '@/modules/people/teachers/fit/testing/teacher-fit.fakes';
import { MergeService } from './merge.service';
import { StudentsService } from './students.service';

const CHILD = { name: 'Reem', tz: 'Asia/Riyadh', program: 'quran', status: 'trial' } as const;
const NEW = { ...CHILD, force: true, guardian: { name: 'Family', phone_e164: '+966501234567' } };
const GIRL = { id: 'girl', status: 'trial', gender: 'female', teacher_id: MAN };

function setup(fit: TeacherFit, results: Record<string, FakeResult[]> = {}) {
  const fake = fakeDb(results);
  const audit = { record: vi.fn() } as unknown as AuditService;
  const service = new StudentsService(fake.db, new GuardiansService(fake.db), audit, fit);
  const written = () => fake.calls.filter((c) => ['insert', 'update', 'rpc'].includes(c.method));
  return { ...fake, service, written };
}

describe("a student's file never brings a man and a girl together (R-OPEN)", () => {
  it('refuses a new girl with a man before even her family is made', async () => {
    const { service, calls } = setup(aManForAGirl(MAN));
    const girl = { ...NEW, gender: 'female' as const, teacher_id: MAN };
    await expect(service.create(girl as never, 'u1')).rejects.toMatchObject(REFUSED);
    expect(calls).toEqual([]);
  });

  it('refuses a man in her file, and the word girl in the file of a boy with a man', async () => {
    const boy = { ...GIRL, gender: 'male' };
    const girl = { ...GIRL, teacher_id: WOMAN };
    const cases = [
      { before: girl, change: { teacher_id: MAN } },
      { before: boy, change: { gender: 'female' as const } },
    ];
    for (const { before, change } of cases) {
      const { service, written } = setup(aFit(), { students: [{ data: before }] });
      await expect(service.update('girl', change, 'u1')).rejects.toMatchObject(REFUSED);
      expect(written()).toEqual([]);
    }
  });

  it('records a girl whose file said nothing of it, under the man who teaches her', async () => {
    const before = { ...GIRL, gender: null };
    const { service, written } = setup(aFit(), { students: [{ data: before }, { data: GIRL }] });
    await service.update('girl', { gender: 'female' }, 'u1');
    expect(written()).toHaveLength(1);
  });

  it('saves a new girl, a new man and a merge while nobody turned the rule on', async () => {
    const off = aManForAGirl(MAN, [], aFitNobodyChose);
    const made = setup(off, {
      guardians: [{ data: null }, { data: { id: 'g' } }],
      students: [{ data: GIRL }],
    });
    const girl = { ...NEW, gender: 'female' as const, teacher_id: MAN };
    await expect(made.service.create(girl as never, 'u1')).resolves.toBeDefined();
    const before = { ...GIRL, teacher_id: WOMAN };
    const edited = setup(aFitNobodyChose(), { students: [{ data: before }, { data: GIRL }] });
    await edited.service.update('girl', { teacher_id: MAN }, 'u1');
    expect(edited.written()).toHaveLength(1);
    const students = [aStudentFile({ id: 'kept' }), aStudentFile({ id: 'second', gender: null })];
    const fit = aFitNobodyChose({ students, planned: { second: [MAN] } });
    const { db } = fakeDb({ 'rpc:merge_students': [{ data: 'm1' }] });
    const merge = { keptId: 'kept', mergedId: 'second', actorId: 'u1' };
    await expect(new MergeService(db, fit).merge(merge)).resolves.toEqual({ merge_id: 'm1' });
  });

  it('saves every other field of a girl whose teacher is a man already', async () => {
    const { service, written } = setup(aFit(), { students: [{ data: GIRL }, { data: GIRL }] });
    await service.update('girl', { level: 'x', teacher_id: MAN, gender: 'female' }, 'u1');
    expect(written()).toHaveLength(1);
  });

  it('refuses a merge that moves the lessons of a man to a girl', async () => {
    const students = [aStudentFile({ id: 'kept' }), aStudentFile({ id: 'second', gender: null })];
    const fit = aFit({ students, planned: { second: [MAN] } });
    const { db, calls } = fakeDb({});
    const merge = new MergeService(db, fit).merge({
      ...{ keptId: 'kept', mergedId: 'second', actorId: 'u1' },
    });
    await expect(merge).rejects.toMatchObject(REFUSED);
    expect(calls).toEqual([]);
  });

  it('lists the teachers who may teach one student, and everybody without one', async () => {
    const teacher = { meeting_link: null };
    const teachers = [
      { ...teacher, id: MAN, display_name_ar: 'M', gender: 'male' },
      { ...teacher, id: WOMAN, display_name_ar: 'W', gender: 'female' },
    ];
    const { service, argsOf } = setup(aFit(), {
      teachers: [{ data: teachers }, { data: teachers }],
    });
    const women = await service.teachersFor({ studentId: 'girl' });
    expect(women.map((t) => t.id)).toEqual([WOMAN]);
    expect(argsOf('teachers', 'select')?.[0]).toContain('gender');
    expect(await service.teachersFor({})).toEqual(teachers);
  });
});
