import { beforeEach, describe, expect, it } from 'vitest';
import { LESSON_ID, OPEN, queries } from '@/modules/teaching/classroom/classroom.fakes';
import { admissionOf, moderation } from '@/modules/teaching/classroom/moderation/moderation.fakes';

// A Meet lesson's room offers no shared mushaf page (docs/73): the join says so with `meet`.
const LINK = 'https://meet.google.com/abc-defg-hij';
let mod: ReturnType<typeof moderation>;
const staff = { lessonId: LESSON_ID, role: 'teacher' as const, name: 'أبرار', principal: { userId: 'u1' } };
const guest = { lessonId: LESSON_ID, role: 'guest' as const, name: 'سهيلة', principal: { joinLinkId: 'l1' } };
const admit = (academyAuto: boolean, input: typeof staff | typeof guest = staff) =>
  admissionOf({ q: queries(), mod, settings: { meeting_link_auto: academyAuto } })
    .admit(input, OPEN);
const flags = (mode: 'static' | 'platform' | null, link: string | null) =>
  mod.roomFlags.mockResolvedValue({ trial: false, pkg: null, mode, link });

beforeEach(() => {
  mod = moderation();
});

describe('RoomAdmission says whether the lesson is held on Meet', () => {
  it('a static teacher with a link of the lesson: meet true, for staff and guests alike', async () => {
    flags('static', LINK);
    expect((await admit(true)).meet).toBe(true);
    expect((await admit(true, guest)).meet).toBe(true);
    expect(mod.roomFlags).toHaveBeenCalledWith(LESSON_ID);
  });

  it('a platform teacher with a link: meet false (our classroom wins)', async () => {
    flags('platform', LINK);
    expect((await admit(false)).meet).toBe(false);
  });

  it('a teacher with no mode follows meeting_link_auto: on is our classroom, off is Meet', async () => {
    flags(null, LINK);
    expect((await admit(true)).meet).toBe(false);
    expect((await admit(false)).meet).toBe(true);
  });

  it('a static teacher with a blank or no link: meet false', async () => {
    flags('static', '  ');
    expect((await admit(false)).meet).toBe(false);
    flags('static', null);
    expect((await admit(false)).meet).toBe(false);
  });
});
