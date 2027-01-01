import { describe, expect, it, vi } from 'vitest';
import { CloudMeter, type RoomServerRepo } from '@/modules/teaching/classroom/livekit/servers';
import type { ParticipantEvent } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { NOW, ROOM } from './room-servers.fakes';

const JOINED = '2026-12-20T15:00:00.000Z';
const AT = '2026-12-20T15:30:00.000Z';
const event = (over: Partial<ParticipantEvent> = {}): ParticipantEvent => ({
  kind: 'joined',
  room: ROOM,
  identity: 'teacher-1',
  sid: 'PA_1',
  joinedAt: JOINED,
  at: AT,
  ...over,
});
const setup = () => {
  const repo = {
    opened: vi.fn().mockResolvedValue(undefined),
    closed: vi.fn().mockResolvedValue(undefined),
    closeRoom: vi.fn().mockResolvedValue(undefined),
  };
  return { repo, meter: new CloudMeter(repo as unknown as RoomServerRepo) };
};

describe('CloudMeter', () => {
  it('a join opens the stay at the time LiveKit says it began', async () => {
    const { repo, meter } = setup();
    await meter.record(event(), NOW);
    expect(repo.opened).toHaveBeenCalledWith({ sid: 'PA_1', room: ROOM, joinedAt: JOINED });
    expect(repo.closed).not.toHaveBeenCalled();
  });

  it('a leave writes the stay first, so one whose join never came is still counted', async () => {
    const { repo, meter } = setup();
    await meter.record(event({ kind: 'left' }), NOW);
    expect(repo.opened).toHaveBeenCalledWith({ sid: 'PA_1', room: ROOM, joinedAt: JOINED });
    expect(repo.closed).toHaveBeenCalledWith('PA_1', AT);
  });

  it('a finished room ends every open stay in it', async () => {
    const { repo, meter } = setup();
    await meter.record(event({ kind: 'finished', sid: '', identity: '' }), NOW);
    expect(repo.closeRoom).toHaveBeenCalledWith(ROOM, AT);
  });

  it('without a time from LiveKit the arrival time counts', async () => {
    const { repo, meter } = setup();
    await meter.record(event({ joinedAt: null, at: null }), NOW);
    const joinedAt = NOW.toISOString();
    expect(repo.opened).toHaveBeenCalledWith({ sid: 'PA_1', room: ROOM, joinedAt });
  });

  it('never throws: the webhook must still acknowledge', async () => {
    const { repo, meter } = setup();
    repo.opened.mockRejectedValue(new Error('db down'));
    await expect(meter.record(event(), NOW)).resolves.toBeUndefined();
  });
});
