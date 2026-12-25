import { describe, expect, it, vi } from 'vitest';
import { fakePushDb, pushService } from '@/common/push/push.fakes';
import type { PushService } from '@/common/push/push.service';
import { lessonRow } from '@/modules/teaching/lessons/lessons.fakes';
import type { TeacherCancelRepo } from '@/modules/teaching/lessons/teacher-me/teacher-cancel.repo';
import { lockScreenText } from '@/common/push/dispatch/push.lock-screen';
import { TeacherCancelPush, teacherCancelEvent } from '@/modules/teaching/lessons/teacher-me/teacher-cancel.push';

const lesson = lessonRow();

function setup(owners: () => Promise<string[]>) {
  const push = { notifyAdmins: vi.fn(), notifyProfiles: vi.fn() };
  const repo = { ownerIds: vi.fn(owners) };
  const notifier = new TeacherCancelPush(
    push as unknown as PushService,
    repo as unknown as TeacherCancelRepo,
  );
  return { push, repo, notifier };
}

describe('teacherCancelEvent (docs/46 D3)', () => {
  it('names the teacher, the student, the Riyadh time and the reason; its own dedup subject', () => {
    const event = teacherCancelEvent(lesson, 'سفر');
    expect(event.subject).toBe(`teacher_cancel:${lesson.id}`);
    expect(event.title).toContain(lesson.teacher?.display_name_ar ?? '');
    expect(String(event.vars.reason)).toContain('سفر');
    expect(String(event.vars.when)).not.toContain('سفر');
    expect(event.vars.student).toBe(lesson.lesson_students[0]?.student?.name);
    expect(event.data).toEqual({ lessonId: lesson.id });
  });
});

describe('the lock screen (review 11-11)', () => {
  it('redacts and clips the typed reason; the time stays', () => {
    const event = teacherCancelEvent(lesson, 'رقم 0501234567');
    const text = lockScreenText({ kind: 'lesson_cancelled', vars: event.vars, title: event.title });
    expect(text.body).toContain('رقم');
    expect(text.body).not.toMatch(/0501234567|050123/);
    const long = teacherCancelEvent(lesson, 'س'.repeat(200));
    const clipped = lockScreenText({ kind: 'lesson_cancelled', vars: long.vars });
    expect(clipped.body).toContain('…');
  });

  it('any other cancel push has no reason and no literal slot', () => {
    const text = lockScreenText({ kind: 'lesson_cancelled', vars: { student: 'سهيلة', when: 'الاثنين' } });
    expect(text.body).not.toContain('{reason}');
  });
});

describe('TeacherCancelPush', () => {
  it('the admins, then the students\' own assistants', async () => {
    const { push, repo, notifier } = setup(async () => ['s-1']);
    await notifier.notify(lesson, 'سفر');
    expect(push.notifyAdmins).toHaveBeenCalledWith('lesson_cancelled', expect.any(Object));
    expect(repo.ownerIds).toHaveBeenCalledWith(lesson.lesson_students.map((s) => s.student_id));
    const owned = { kind: 'lesson_cancelled', profileIds: ['s-1'] };
    expect(push.notifyProfiles).toHaveBeenCalledWith(expect.objectContaining(owned));
  });

  it('an owner who teaches today is not told, and no other assistant instead', async () => {
    const roles = { adm: 'admin', sells: 'sales', other: 'sales', teaches: 'teacher' };
    const { db, writes } = fakePushDb(
      Object.entries(roles).map(([id, role]) => ({ id, role, push_tokens: [] })),
    );
    const told = async (owners: string[]) => {
      const repo = { ownerIds: async () => owners } as unknown as TeacherCancelRepo;
      await new TeacherCancelPush(pushService(db), repo).notify(lesson, 'سفر');
      return writes.splice(0).map((w) => Reflect.get(Object(w.value), 'profile_id'));
    };
    expect(await told(['teaches', 'sells'])).toEqual(['adm', 'sells']);
    expect(await told(['teaches'])).toEqual(['adm']);
  });

  it('no owner: never every assistant', async () => {
    const { push, notifier } = setup(async () => []);
    await notifier.notify(lesson, 'سفر');
    expect(push.notifyProfiles).not.toHaveBeenCalled();
  });

  it('an owners lookup failure is logged, never thrown (the cancel is saved)', async () => {
    const { push, notifier } = setup(async () => {
      throw new Error('db down');
    });
    await expect(notifier.notify(lesson, 'سفر')).resolves.toBeUndefined();
    expect(push.notifyAdmins).toHaveBeenCalled();
    expect(push.notifyProfiles).not.toHaveBeenCalled();
  });
});
