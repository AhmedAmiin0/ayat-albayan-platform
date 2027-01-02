import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { item, LESSON_ID, TEACHER_ID } from '@/modules/platform/google-sync/google-sync.fakes';
import { CAL, JOIN_URL, lessonSource, setup } from './calendar.writer.fixture';

const PAGE = `https://app.example/classroom/${LESSON_ID}`;
const MEET = 'https://meet.google.com/abc-defg-hij';

const CALENDARS = { teacher_event: CAL, main_event: 'primary' } as const;

/** The entry written for a lesson with this link: its place and its text. */
async function written(link: string | null, kind: keyof typeof CALENDARS) {
  const s = setup(lessonSource({}, { link }));
  await s.writer.write(item({ kind }), s.live);
  const [event] = s.google.events.get(CALENDARS[kind])?.values() ?? [];
  return { links: s.links, place: event?.location, text: event?.description ?? '' };
}

describe('the way into our classroom in a calendar entry', () => {
  beforeEach(() => vi.stubEnv('WEB_ORIGIN', 'https://app.example'));
  afterEach(() => vi.unstubAllEnvs());

  it('the teacher’s own calendar: the signed link the staff app opens, to the lesson’s end', async () => {
    const { links, place, text } = await written(PAGE, 'teacher_event');
    expect(place).toBe(JOIN_URL);
    expect(text).toContain(JOIN_URL);
    expect(text).not.toContain('/classroom/');
    const signedFor = { id: LESSON_ID, teacherId: TEACHER_ID, ends_at: '2026-10-25T14:45:00Z' };
    expect(links.forLesson).toHaveBeenCalledWith(signedFor);
  });

  it('the academy’s main calendar keeps the page: the signed link names the teacher', async () => {
    const { links, place } = await written(PAGE, 'main_event');
    expect(place).toBe(PAGE);
    expect(links.forLesson).not.toHaveBeenCalled();
  });

  it('a Meet lesson keeps its plain link, a lesson without one stays without', async () => {
    expect((await written(MEET, 'teacher_event')).place).toBe(MEET);
    const none = await written(null, 'teacher_event');
    expect(none.text).not.toContain('http');
    expect(none.links.forLesson).not.toHaveBeenCalled();
  });

  it('no signed links (no secret): the page, as before', async () => {
    const s = setup(lessonSource({}, { link: PAGE }));
    s.links.forLesson.mockResolvedValue(null);
    await s.writer.write(item(), s.live);
    const [event] = s.google.events.get(CAL)?.values() ?? [];
    expect(event?.location).toBe(PAGE);
  });
});
