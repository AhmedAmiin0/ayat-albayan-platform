import { describe, expect, it, vi } from 'vitest';
import { LESSON_ROOM, NOW, seat } from '@/modules/teaching/classroom/agora/agora.fakes';
import type { AgoraNotice } from '@/modules/teaching/classroom/agora/notices/agora-notice.types';
import { AgoraNotices } from '@/modules/teaching/classroom/agora/notices/agora-notices.service';
import { RoomOnAgora } from '@/modules/teaching/classroom/agora/notices/room-on-agora';
import { notices, AT } from './agora-notices.fakes';

const said = { id: 'notice-1', room: LESSON_ROOM, at: AT, seq: 7 };
const JOINED: AgoraNotice = { ...said, kind: 'joined', uid: 1001, seconds: 0 };
const LEFT: AgoraNotice = { ...said, kind: 'left', uid: 1001, seconds: 610 };
const FINISHED: AgoraNotice = { ...said, kind: 'finished', uid: 0, seconds: 0 };
const person = { room: LESSON_ROOM, identity: seat().identity, sid: '', joinedAt: null, at: AT };
const nobody = { ...person, identity: '' };

type Parts = ReturnType<typeof notices>;
const take = (parts: Parts, notice: AgoraNotice): Promise<void> => {
  const { usage, seats, servers, presence, api } = parts;
  return new AgoraNotices(usage, new RoomOnAgora(servers, api), seats, presence).take(notice, NOW);
};

describe('AgoraNotices', () => {
  it('a join counts the time and marks the person inside, by their identity', async () => {
    const parts = notices();
    await take(parts, JOINED);
    expect(parts.usage.joined).toHaveBeenCalledWith(1001, AT);
    expect(parts.presence.record).toHaveBeenCalledWith({ ...person, kind: 'joined' }, NOW);
    expect(parts.api.closeChannel).not.toHaveBeenCalled();
  });

  it('a leave stores its seconds under the notice’s id and marks the person gone', async () => {
    const parts = notices();
    await take(parts, LEFT);
    const stay = { notice_id: 'notice-1', room: LESSON_ROOM, uid: 1001, seconds: 610, left_at: AT };
    expect(parts.usage.left).toHaveBeenCalledWith(stay);
    expect(parts.presence.record).toHaveBeenCalledWith({ ...person, kind: 'left' }, NOW);
  });

  it('is stored at its place among the person’s events, not at Agora’s whole second', async () => {
    const at = '2026-10-05T16:05:00.001Z';
    const parts = notices();
    parts.seats.placeOf.mockResolvedValue({ at, fresh: true });
    await take(parts, JOINED);
    expect(parts.seats.placeOf).toHaveBeenCalledWith(JOINED);
    expect(parts.usage.joined).toHaveBeenCalledWith(1001, at);
    expect(parts.presence.record).toHaveBeenCalledWith({ ...person, kind: 'joined', at }, NOW);
  });

  it('an older leave that comes after the next join counts, and marks nobody gone', async () => {
    const at = '2026-10-05T16:04:59.999Z';
    const parts = notices();
    parts.seats.placeOf.mockResolvedValue({ at, fresh: false });
    await take(parts, LEFT);
    const stay = expect.objectContaining({ seconds: 610, left_at: at });
    expect(parts.usage.left).toHaveBeenCalledWith(stay);
    expect(parts.presence.record).not.toHaveBeenCalled();
  });

  it('a screen, or a number that is no seat, is counted but is never a person', async () => {
    const parts = notices(null);
    await take(parts, { ...LEFT, uid: 2001 });
    expect(parts.usage.left).toHaveBeenCalledWith(expect.objectContaining({ uid: 2001 }));
    expect(parts.presence.record).not.toHaveBeenCalled();
  });

  it('a seat of another room is not marked inside this one', async () => {
    const parts = notices(seat({ room: 'lesson-other' }));
    await take(parts, JOINED);
    expect(parts.presence.record).not.toHaveBeenCalled();
  });

  it('the end of the room marks everyone gone', async () => {
    const parts = notices();
    await take(parts, FINISHED);
    expect(parts.presence.record).toHaveBeenCalledWith({ ...nobody, kind: 'finished' }, NOW);
    expect(parts.usage.left).not.toHaveBeenCalled();
  });

  it('a room we did not name (the console’s test) touches nothing', async () => {
    const parts = notices();
    await take(parts, { ...JOINED, room: 'test_webhook' });
    expect(parts.usage.joined).not.toHaveBeenCalled();
    expect(parts.servers.serverOf).not.toHaveBeenCalled();
    expect(parts.presence.record).not.toHaveBeenCalled();
  });
});

describe('AgoraNotices, a room that moved to LiveKit', () => {
  const moved = (): Parts => {
    const parts = notices();
    parts.servers.serverOf.mockResolvedValue('cloud');
    return parts;
  };

  it('its end on Agora does not empty the room where it is now', async () => {
    const parts = moved();
    await take(parts, FINISHED);
    expect(parts.presence.record).not.toHaveBeenCalled();
  });

  it('someone coming in there is put out again, for the life of the longest token', async () => {
    const parts = moved();
    await take(parts, JOINED);
    expect(parts.api.closeChannel).toHaveBeenCalledWith(LESSON_ROOM, 4 * 3600);
    expect(parts.usage.joined).toHaveBeenCalled();
    expect(parts.presence.record).toHaveBeenCalledOnce();
  });

  it('someone leaving there is still marked gone: identities are new at each join', async () => {
    const parts = moved();
    await take(parts, LEFT);
    expect(parts.presence.record).toHaveBeenCalledOnce();
    expect(parts.api.closeChannel).not.toHaveBeenCalled();
  });

  it('a failed read counts as «still on Agora»: nobody is put out by a hiccup', async () => {
    const parts = notices();
    parts.servers.serverOf.mockRejectedValue(new Error('db down'));
    await take(parts, JOINED);
    expect(parts.api.closeChannel).not.toHaveBeenCalled();
    expect(parts.presence.record).toHaveBeenCalledOnce();
  });
});

describe('AgoraNotices, when something is down', () => {
  const down = () => vi.fn().mockRejectedValue(new Error('db down'));

  it('hours that could not be written fail the notice: Agora sends it again', async () => {
    const parts = { ...notices(), usage: { joined: down(), left: down() } };
    await expect(take(parts, LEFT)).rejects.toThrow('db down');
    expect(parts.presence.record).toHaveBeenCalledOnce();
  });

  it('so does an order that could not be read: nothing is stored at a guessed time', async () => {
    const parts = notices();
    parts.seats.placeOf.mockRejectedValue(new Error('db down'));
    await expect(take(parts, LEFT)).rejects.toThrow('db down');
    expect(parts.usage.left).not.toHaveBeenCalled();
  });

  it('a failed seat read, presence or closing is only logged', async () => {
    const parts = notices();
    parts.seats.byUid = down();
    await expect(take(parts, LEFT)).resolves.toBeUndefined();
    const other = { ...notices(), presence: { record: down() }, api: { closeChannel: down() } };
    other.servers.serverOf.mockResolvedValue('local');
    await expect(take(other, JOINED)).resolves.toBeUndefined();
  });
});
