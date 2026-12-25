import { lessonRoomName, meetingRoomName } from '@ab/schedule';
import { beforeEach, describe, expect, it } from 'vitest';
import { AgoraError } from '@/modules/teaching/classroom/agora';
import { seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import {
  ADMIN,
  CONFIG,
  LESSON_ID,
  queries,
  TEACHER,
} from '@/modules/teaching/classroom/classroom.fakes';
import {
  agoraControl,
  roomControls,
} from '@/modules/teaching/classroom/engines/room-control.fakes';
import {
  MEETING_ID,
  meetingQueries,
} from '@/modules/teaching/classroom/internal-meetings/internal-meetings.fakes';
import { InternalMeetingKickService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.kick.service';
import type { InternalMeetingsRepo } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.repo';
import { LivekitApi } from '@/modules/teaching/classroom/livekit/livekit-api';
import { KickService } from '@/modules/teaching/classroom/moderation/kick.service';
import {
  http,
  moderation,
  rolesOf,
  roomPersons,
} from '@/modules/teaching/classroom/moderation/moderation.fakes';
import type { ModerationRepo } from '@/modules/teaching/classroom/moderation/moderation.repo';
import {
  MeetingMuteService,
  MuteService,
} from '@/modules/teaching/classroom/moderation/mute.service';
import type { RoomPersonRepo } from '@/modules/teaching/classroom/moderation/room-person.repo';
import {
  MeetingShareGrantService,
  ShareGrantService,
} from '@/modules/teaching/classroom/moderation/share-grant.service';

// The same four acts on a room that is on Agora: same codes, and not one call to LiveKit.

const FOUR_HOURS = 4 * 60 * 60;
const GUEST = seat().identity;
const LESSON = lessonRoomName(LESSON_ID);
const MEETING = meetingRoomName(MEETING_ID);
const inLesson = { user: ADMIN, id: LESSON_ID, identity: GUEST };
const inMeeting = { user: TEACHER, id: MEETING_ID, identity: GUEST };

let post: ReturnType<typeof http>;
let mod: ReturnType<typeof moderation>;

function services(room: string, over: Partial<Parameters<typeof agoraControl>[0]> = {}) {
  const { control, steps } = agoraControl({ seats: [seat({ room })], ...over });
  const rooms = roomControls(new LivekitApi(CONFIG, post), { stored: 'agora', agora: control });
  const roles = rolesOf({ q: queries() });
  const blocks = mod as unknown as ModerationRepo;
  const meetings = meetingQueries() as unknown as InternalMeetingsRepo;
  const persons = roomPersons();
  return {
    steps,
    persons,
    kick: new KickService(roles, blocks, rooms, persons as unknown as RoomPersonRepo),
    mute: new MuteService(roles, blocks, rooms),
    share: new ShareGrantService(roles, blocks, rooms),
    meetingKick: new InternalMeetingKickService(meetings, rooms),
    meetingMute: new MeetingMuteService(meetings, rooms),
    meetingShare: new MeetingShareGrantService(meetings, rooms),
  };
}

beforeEach(() => {
  post = http();
  mod = moderation();
});

describe('a lesson on Agora', () => {
  it('a removal blocks the person, then puts their numbers out', async () => {
    const t = services(LESSON);
    await t.kick.remove({ user: ADMIN, lessonId: LESSON_ID, identity: GUEST });
    expect(mod.block).toHaveBeenCalledTimes(1);
    expect(t.steps).toEqual([
      ['removed', LESSON, GUEST],
      ['banned', LESSON, [1001, 2001], FOUR_HOURS],
    ]);
    expect(post).not.toHaveBeenCalled();
  });

  it('every seat they took goes too: who is inside first, then a page they reloaded', async () => {
    const again = seat({ room: LESSON, uid: 1002, screen_uid: 2002, identity: 'guest-2' });
    const t = services(LESSON, { seats: [again, seat({ room: LESSON })] });
    t.persons.identitiesOf.mockResolvedValue({ inside: [], left: ['guest-2'] });
    await t.kick.remove({ user: ADMIN, lessonId: LESSON_ID, identity: GUEST });
    expect(t.steps).toEqual([
      ['removed', LESSON, GUEST, 'guest-2'],
      ['banned', LESSON, [1001, 2001], FOUR_HOURS],
      ['banned', LESSON, [1002, 2002], FOUR_HOURS],
    ]);
  });

  it('a removal Agora refuses is 502 livekit_error, and the block stays', async () => {
    const t = services(LESSON, { fails: new AgoraError(500, 'internal') });
    const kick = t.kick.remove({ user: ADMIN, lessonId: LESSON_ID, identity: GUEST });
    await expect(kick).rejects.toMatchObject({ status: 502, response: { code: 'livekit_error' } });
    expect(mod.block).toHaveBeenCalledTimes(1);
  });

  it('a mute and a share right: done on the seat', async () => {
    const t = services(LESSON);
    await t.mute.lesson({ ...inLesson, source: 'microphone' });
    await t.share.lesson({ ...inLesson, allow: true });
    expect(t.steps).toEqual([['share', 1001, true]]);
    expect(post).not.toHaveBeenCalled();
  });

  it('404 participant_not_found for someone without a seat there', async () => {
    const t = services(LESSON, { seats: [] });
    const missing = { status: 404, response: { code: 'participant_not_found' } };
    const mute = t.mute.lesson({ ...inLesson, source: 'camera' });
    await expect(mute).rejects.toMatchObject(missing);
    await expect(t.share.lesson({ ...inLesson, allow: true })).rejects.toMatchObject(missing);
  });
});

describe('an internal meeting on Agora', () => {
  it('remove, mute and share go to the seat too', async () => {
    const t = services(MEETING);
    await t.meetingMute.meeting({ ...inMeeting, source: 'camera' });
    await t.meetingShare.meeting({ ...inMeeting, allow: false });
    await t.meetingKick.remove(inMeeting);
    expect(t.steps).toEqual([
      ['share', 1001, false],
      ['banned', MEETING, [2001], FOUR_HOURS],
      ['to ban', 1001, []],
      ['removed', MEETING, GUEST],
      ['banned', MEETING, [1001, 2001], FOUR_HOURS],
    ]);
    expect(post).not.toHaveBeenCalled();
  });
});
