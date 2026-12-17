import { describe, expect, it } from 'vitest';
import { fakeTeacherAlert } from '@/modules/teaching/booking/teacher/teacher-alert.fakes';
import { teacherAlerts, type AlertLesson } from '@/modules/teaching/booking/teacher/teacher-alert.plan';

// docs/19 «crm driver»: teacher_new_student on a crm line = the CRM's teacher_lesson_v2 (the old script's).
// The values themselves: teacherLessonCrm (messaging/reminders/plan/teacher-lesson.crm.test.ts).

const NOW = new Date('2026-10-01T08:00:00Z');
const TEACHER = { id: 'T1', profile_id: 'P1', phone_e164: '+201001234567', tz: 'Africa/Cairo', display_name_ar: 'أ. خالد' };
const LESSON: AlertLesson = { id: 'L1', starts_at: '2026-10-04T14:00:00Z', ends_at: '2026-10-04T14:45:00Z', teacher: TEACHER };
const STUDENTS = [{ id: 's1', name: 'سهيلة', code: 'AB-0101' }, { id: 's2', name: 'مريم', code: 'AB-0102' }];

describe('teacherAlerts on a crm line', () => {
  it('the queued row keeps the Meta values {{1}}–{{3}} and adds crm beside them', () => {
    const [plan] = teacherAlerts({ lessons: [LESSON], students: STUDENTS, kind: 'trial', now: NOW });
    expect(plan?.message?.template_params).toMatchObject({
      '1': 'سهيلة ومريم',
      '3': 'تجريبية',
      crm: { buttons: ['classroom/L1', 'teacher/report/L1'] },
    });
  });
});

interface Row {
  template_params: { crm?: { buttons?: string[] } };
}

describe('TeacherAlert as teacher_lesson_v2 on a crm line: the join button', () => {
  const MEET = 'https://meet.google.com/abc-defg-hij';
  const buttons = async (meeting_mode: string) => {
    const lesson = { ...LESSON, meeting_link: MEET, teacher: { ...TEACHER, meeting_mode } };
    const fake = fakeTeacherAlert({ lessons: [lesson] });
    fake.queries.students.mockImplementation(async () => STUDENTS);
    await fake.alert.toTeachers({ lessonIds: ['L1'], studentIds: ['s1', 's2'], kind: 'trial' });
    const [row] = (fake.queries.queue.mock.calls[0]?.[0] ?? []) as readonly Row[];
    return row?.template_params.crm?.buttons;
  };

  it('a platform lesson: never the Meet code', async () => {
    expect(await buttons('platform')).toEqual(['classroom/L1', 'teacher/report/L1']);
  });

  it('a static lesson: the Meet code as before', async () => {
    expect(await buttons('static')).toEqual(['abc-defg-hij', 'teacher/report/L1']);
  });
});
