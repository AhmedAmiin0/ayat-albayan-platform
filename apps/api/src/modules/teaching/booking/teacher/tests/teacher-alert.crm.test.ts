import { afterEach, describe, expect, it, vi } from 'vitest';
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
  template_key: string;
  template_params: { '6'?: string; buttons?: string[]; crm?: { buttons?: string[] } };
}

describe('TeacherAlert on a crm line: v2 carries a Meet code or does not go', () => {
  const MEET = 'https://meet.google.com/abc-defg-hij';
  afterEach(() => vi.unstubAllEnvs());
  const alert = async (meeting_mode: string, v3: boolean) => {
    vi.stubEnv('WA_PROVIDER', 'crm');
    vi.stubEnv('WEB_ORIGIN', 'https://app.example');
    const lesson = { ...LESSON, meeting_link: MEET, teacher: { ...TEACHER, meeting_mode } };
    const fake = fakeTeacherAlert({ lessons: [lesson], v3 });
    fake.queries.students.mockImplementation(async () => STUDENTS);
    await fake.alert.toTeachers({ lessonIds: ['L1'], studentIds: ['s1', 's2'], kind: 'trial' });
    const rows = (fake.queries.queue.mock.calls[0]?.[0] ?? []) as readonly Row[];
    return { rows, push: fake.push };
  };

  it('a platform lesson goes as v3: the classroom in {{6}}, the /join token, no v2 values', async () => {
    const { rows } = await alert('platform', true);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.template_key).toBe('teacher_lesson_v3');
    expect(rows[0]?.template_params).toMatchObject({
      '6': 'https://app.example/classroom/L1',
      buttons: ['join-L1', 'L1'],
    });
    expect(rows[0]?.template_params.crm).toBeUndefined();
    expect(JSON.stringify(rows)).not.toContain('abc-defg-hij');
  });

  it('a platform lesson without v3: teacher_new_student with no link, never v2 or Meet', async () => {
    const { rows, push } = await alert('platform', false);
    expect(rows).toHaveLength(1);
    expect(rows[0]?.template_key).toBe('teacher_new_student');
    expect(rows[0]?.template_params).toMatchObject({ '1': 'سهيلة ومريم', '3': 'تجريبية' });
    expect(rows[0]?.template_params.crm).toBeUndefined();
    expect(JSON.stringify(rows)).not.toContain('abc-defg-hij');
    expect(push.notifyProfiles).toHaveBeenCalledTimes(1);
  });

  it('a static lesson without v3: v2 with the Meet code, as before', async () => {
    const { rows } = await alert('static', false);
    expect(rows[0]?.template_key).toBe('teacher_new_student');
    expect(rows[0]?.template_params.crm?.buttons).toEqual(['abc-defg-hij', 'teacher/report/L1']);
  });
});
