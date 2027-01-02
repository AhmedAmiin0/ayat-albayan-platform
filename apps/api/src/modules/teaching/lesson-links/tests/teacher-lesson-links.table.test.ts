import {
  linkRowOf,
  TEACHER_JOIN_BUTTON_URL,
  TEACHER_REPORT_BUTTON_URL,
  teacherJoinTokenSchema,
} from '@ab/shared';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { TeacherReportLinks } from '@/modules/reporting/reports';
import { verifyTeacherJoin, verifyTeacherMeet } from '@/modules/teaching/lesson-links/join-token';
import { TeacherLessonLinks } from '@/modules/teaching/lesson-links/teacher-lesson-links';

// docs/72 Part 6: the teacher's two template buttons, filled the way the api fills them, open the
// staff app; the signed-in report page of plain-text messages stays a browser link.
const SECRET = 's'.repeat(40);
const LESSON = {
  id: '00000000-0000-4000-8000-0000000000d1',
  teacherId: '00000000-0000-4000-8000-0000000000b1',
  ends_at: '2026-11-06T12:30:00Z',
};
const button = (template: string, suffix: string): string => template.replace('{{1}}', suffix);

async function tokensOf(secret: string | null = SECRET, api = 'https://api.ayatalbayan.com') {
  vi.stubEnv('WEB_ORIGIN', 'https://app.ayatalbayan.com,https://family.ayatalbayan.com');
  vi.stubEnv('API_PUBLIC_URL', api);
  return new TeacherLessonLinks(new TeacherReportLinks(), { secret }).forLesson(LESSON);
}

describe("the teacher's lesson links against the links table", () => {
  afterEach(() => vi.unstubAllEnvs());

  it('the join button is the staff /join/ on the api host, its token the staff app reads', async () => {
    const tokens = await tokensOf();
    const join = tokens?.join ?? '';
    expect(teacherJoinTokenSchema.safeParse(join).success).toBe(true);
    const row = linkRowOf(button(TEACHER_JOIN_BUTTON_URL, join));
    expect(row).toMatchObject({
      audience: 'staff',
      app: 'staff',
      host: 'api.ayatalbayan.com',
      prefix: '/join/',
    });
  });

  it('the address written in a text is the button’s own, on a link the staff app claims', async () => {
    const tokens = await tokensOf();
    expect(tokens?.joinUrl).toBe(button(TEACHER_JOIN_BUTTON_URL, tokens?.join ?? '-'));
    expect(linkRowOf(tokens?.joinUrl ?? '')).toMatchObject({ app: 'staff', claimed: true });
  });

  it('no public https address of the api: none to write in a text, never this machine’s own', async () => {
    for (const address of ['', 'http://api.ayatalbayan.com']) {
      const tokens = await tokensOf(SECRET, address);
      expect(tokens?.join).toHaveLength(71);
      expect(tokens?.joinUrl).toBeNull();
    }
  });

  it('the join link outlives a move of the lesson, the Meet button closes with it', async () => {
    const tokens = await tokensOf();
    const nextWeek = new Date('2026-11-13T12:00:00Z');
    const { lessonId } = verifyTeacherJoin(SECRET, tokens?.join ?? '', nextWeek) ?? {};
    expect(lessonId).toBe(LESSON.id);
    expect(verifyTeacherMeet(SECRET, tokens?.meet ?? '', nextWeek)).toBeNull();
  });

  it('the report button is the staff /teacher-report/', async () => {
    const tokens = await tokensOf();
    const row = linkRowOf(button(TEACHER_REPORT_BUTTON_URL, tokens?.report.suffix ?? ''));
    expect(row).toMatchObject({
      audience: 'staff',
      app: 'staff',
      claimed: true,
      prefix: '/teacher-report/',
    });
  });

  it('the report page of plain-text messages is the shared /teacher/', async () => {
    const tokens = await tokensOf();
    expect(linkRowOf(tokens?.report.url ?? '')).toMatchObject({
      audience: 'shared',
      prefix: '/teacher/',
    });
  });

  it('no secret: no links to send', async () => {
    expect(await tokensOf(null)).toBeNull();
  });
});
