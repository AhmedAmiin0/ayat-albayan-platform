import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeacherReportLinks } from '@/modules/reporting/reports';
import { TeacherLessonLinks } from '@/modules/teaching/lesson-links';
import { sampleLesson } from './reminders.fakes';
import { ReminderTeacherLinks } from './reminders.teacher-links';

// No url shortener: the reminder path is wired without any database or ShortLinks at all, so
// it cannot insert a short_links row (the report link is the signed-in portal page).

const SECRET = 's'.repeat(40);
const TEACHER = '00000000-0000-4000-8000-0000000000b1';
const LESSON = '00000000-0000-4000-8000-0000000000d1';
const TEACHER_ROW = { display_name_ar: 'هدى', phone_e164: '+966500000201', tz: 'Asia/Riyadh' };
const NONE = { join: '', joinUrl: '', meet: '', report: { suffix: 'x', url: '' } };

describe('the reminder’s teacher links, wired for real', () => {
  afterEach(() => vi.unstubAllEnvs());

  it('a signed join token and the portal page; no short link (no db, no /r/)', async () => {
    vi.stubEnv('WEB_ORIGIN', 'https://app.example');
    vi.stubEnv('API_PUBLIC_URL', 'https://api.example');
    const lessonLinks = new TeacherLessonLinks(new TeacherReportLinks(), { secret: SECRET });
    const service = new ReminderTeacherLinks(lessonLinks);
    const lesson = sampleLesson({ id: LESSON, teacher: { ...TEACHER_ROW, id: TEACHER } });
    const now = new Date(Date.parse(lesson.starts_at) - 30 * 60_000);
    const built = await service.build([lesson], { minutesBefore: 60, now });
    const links = built.get(LESSON) ?? NONE;
    expect(links.report).toEqual({ suffix: LESSON, url: `https://app.example/teacher/report/${LESSON}` });
    expect(links.join).toHaveLength(71);
    expect(links.join).not.toBe(LESSON);
    expect(links.joinUrl).toMatch(/^https:\/\/api\.example\/join\/[\w-]{48}\.[\w-]{22}$/);
    expect(links.joinUrl).not.toContain(links.join);
    expect(links.meet).toHaveLength(71);
    expect(links.meet).not.toBe(links.join);
    expect(JSON.stringify(links)).not.toContain('/r/');
  });
});
