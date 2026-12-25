import { describe, expect, it } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { LivekitRoomControl } from '@/modules/teaching/classroom/engines/room-control.livekit.adapter';
import { LivekitApi, LivekitError } from '@/modules/teaching/classroom/livekit/livekit-api';
import { sentBody } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import { http } from '@/modules/teaching/classroom/moderation/moderation.fakes';

const NOW = new Date('2026-10-30T12:00:00.000Z');
const who = { room: 'lesson-1', identity: 'guest-0123456789ab' };
const person = { room: who.room, inside: [who.identity], left: [] };
const over = (answer: Parameters<typeof http>[0] = {}) => {
  const post = http(answer);
  const control = new LivekitRoomControl(new LivekitApi(CONFIG, post));
  const methods = () => post.mock.calls.map(([url]) => url.split('/').pop());
  return { control, post, methods };
};
const gone = { status: 404, body: { code: 'not_found' } };
const broken = { status: 500, body: { code: 'internal' } };

describe('LivekitRoomControl', () => {
  it('is configured when LIVEKIT_* are set', () => {
    expect(over().control.configured).toBe(true);
    expect(new LivekitRoomControl(new LivekitApi(null, null)).configured).toBe(false);
  });

  it('removes, and revokes first when what they hold must not work any more', async () => {
    const t = over();
    await t.control.remove(who);
    expect(t.methods()).toEqual(['RemoveParticipant']);
    await t.control.revokeAndRemove(person);
    expect(t.methods().slice(1)).toEqual(['UpdateParticipant', 'RemoveParticipant']);
  });

  it('every window of theirs that is inside, in turn; one they left needs no call', async () => {
    const t = over();
    await t.control.revokeAndRemove({
      ...person,
      inside: ['guest-1', 'guest-2'],
      left: ['guest-3'],
    });
    const asked = t.post.mock.calls.map(([, init]) => sentBody(init));
    expect(asked).toEqual([
      expect.objectContaining({ identity: 'guest-1' }),
      { room: who.room, identity: 'guest-1' },
      expect.objectContaining({ identity: 'guest-2' }),
      { room: who.room, identity: 'guest-2' },
    ]);
  });

  it('mutes the published track of that source', async () => {
    const t = over({ body: { tracks: [{ sid: 'TR_1', source: 'MICROPHONE' }] } });
    await t.control.mute({ ...who, source: 'microphone' });
    expect(t.methods()).toEqual(['GetParticipant', 'MutePublishedTrack']);
    const muted = { ...who, track_sid: 'TR_1', muted: true };
    expect(sentBody(t.post.mock.calls[1]?.[1])).toEqual(muted);
  });

  it.each([
    ['guest', true],
    ['guardian', false],
  ] as const)('a share right keeps what a %s token had: data %s', async (role, data) => {
    const t = over();
    await t.control.setScreenShare({ ...who, role, allow: true });
    const { permission } = sentBody(t.post.mock.calls[0]?.[1]) as { permission: object };
    expect(permission).toMatchObject({ can_publish_data: data });
  });

  it('someone who is not in the room: already gone for a removal, 404 for the rest', async () => {
    const { control } = over(gone);
    const missing = { status: 404, response: { code: 'participant_not_found' } };
    await expect(control.revokeAndRemove(person)).resolves.toBeUndefined();
    await expect(control.mute({ ...who, source: 'camera' })).rejects.toMatchObject(missing);
    const share = control.setScreenShare({ ...who, role: 'guest', allow: true });
    await expect(share).rejects.toMatchObject(missing);
  });

  it('a refusal of LiveKit is 502 livekit_error', async () => {
    const { control } = over(broken);
    const refused = { status: 502, response: { code: 'livekit_error' } };
    await expect(control.remove(who)).rejects.toMatchObject(refused);
    await expect(control.revokeAndRemove(person)).rejects.toMatchObject(refused);
    await expect(control.mute({ ...who, source: 'camera' })).rejects.toMatchObject(refused);
  });

  it('close says whether the room was still there, and passes a refusal on', async () => {
    expect(await over().control.close('lesson-1', NOW)).toBe(true);
    expect(await over(gone).control.close('lesson-1', NOW)).toBe(false);
    await expect(over(broken).control.close('lesson-1', NOW)).rejects.toThrow(LivekitError);
  });
});

describe('LivekitRoomControl.list', () => {
  const secs = (min: number) => String(Math.floor(NOW.getTime() / 1000) - min * 60);

  it('reads ListRooms: creation_time_ms first, else creation_time (seconds)', async () => {
    const rooms = [
      { name: 'a', creation_time: secs(10), creation_time_ms: String(NOW.getTime() - 60_000) },
      { name: 'b', creation_time: secs(10) },
      { name: 'c' },
      { nope: true },
      null,
    ];
    expect(await over({ body: { rooms } }).control.list()).toEqual([
      { name: 'a', createdAt: new Date('2026-10-30T11:59:00.000Z') },
      { name: 'b', createdAt: new Date('2026-10-30T11:50:00.000Z') },
      { name: 'c', createdAt: null },
    ]);
  });

  it('no room is an empty list', async () => {
    expect(await over().control.list()).toEqual([]);
  });
});
