import { UnauthorizedException } from '@nestjs/common';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import { LivekitWebhookService } from '@/modules/teaching/classroom/livekit/livekit-webhook.service';
import { WebhookIntake } from '@/modules/teaching/classroom/livekit/servers';
import { recordingQueries, signedWebhook } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import type { RecordingLifecycle } from '@/modules/teaching/classroom/recordings/recording.lifecycle';
import type { RecordingRepo } from '@/modules/teaching/classroom/recordings/recording.repo';
import type { RoomPresenceService } from '@/modules/teaching/classroom/live/room-presence.service';

const NOW = new Date('2026-10-05T17:00:00Z');
let rq: ReturnType<typeof recordingQueries>;
let life: { afterLeft: ReturnType<typeof vi.fn>; afterEgressEnded: ReturnType<typeof vi.fn> };
let presence: { record: ReturnType<typeof vi.fn> };
const roomsOn = (server: 'cloud' | 'local') => ({
  hasMoved: vi.fn(async () => server === 'local'),
  closeOnCloud: vi.fn(async () => undefined),
});
const service = (
  config: typeof CONFIG | null = CONFIG,
  intake = new WebhookIntake(config, null, { record: vi.fn() }, roomsOn('local')),
) =>
  new LivekitWebhookService(intake, rq as unknown as RecordingRepo, life as unknown as RecordingLifecycle, presence as unknown as RoomPresenceService);
const post = (event: object) => {
  const rawBody = Buffer.from(JSON.stringify(event));
  return { rawBody, authorization: signedWebhook(rawBody, { now: NOW }) };
};

beforeEach(() => {
  rq = recordingQueries();
  life = { afterLeft: vi.fn().mockResolvedValue('idle'), afterEgressEnded: vi.fn().mockResolvedValue('idle') };
  presence = { record: vi.fn().mockResolvedValue(undefined) };
});

describe('LivekitWebhookService', () => {
  it('egress failed: the running row turns failed with the reason', async () => {
    await service().handle(post({ event: 'egress_ended', egressInfo: { egressId: 'EG_1', status: 'EGRESS_FAILED', error: 'no space' } }), NOW);
    expect(rq.finishByEgress).toHaveBeenCalledWith('EG_1', { status: 'failed', endedAt: NOW.toISOString(), error: 'no space' });
  });

  it('an egress ending with its room checks whether to record again; a participant leaving whether to stop', async () => {
    const info = { egressId: 'EG_1', status: 'EGRESS_COMPLETE', roomName: 'meeting-1' };
    await service().handle(post({ event: 'egress_ended', egressInfo: info }), NOW);
    expect(life.afterEgressEnded).toHaveBeenCalledWith({ room: 'meeting-1', status: 'done' });
    await service().handle(post({ event: 'participant_left', room: { name: 'lesson-1' }, participant: { identity: 'guest-1' } }), NOW);
    expect(life.afterLeft).toHaveBeenCalledWith(expect.objectContaining({ room: 'lesson-1', identity: 'guest-1' }));
  });

  it('a participant joining or leaving is who is inside now; joining never stops a recording', async () => {
    const room = { name: 'lesson-1' };
    await service().handle(post({ event: 'participant_joined', room, participant: { identity: 'teacher-1' } }), NOW);
    expect(presence.record).toHaveBeenCalledWith({ kind: 'joined', room: 'lesson-1', identity: 'teacher-1', sid: '', joinedAt: null, at: null }, NOW);
    expect(life.afterLeft).not.toHaveBeenCalled();
    await service().handle(post({ event: 'participant_left', room, participant: { identity: 'guest-1' } }), NOW);
    expect(presence.record).toHaveBeenLastCalledWith({ kind: 'left', room: 'lesson-1', identity: 'guest-1', sid: '', joinedAt: null, at: null }, NOW);
  });

  it('an event LiveKit Cloud signed is counted, and is who is inside now as well', async () => {
    const meter = { record: vi.fn().mockResolvedValue(undefined) };
    const cloud = { ...CONFIG, apiKey: 'cloud-key' };
    const body = { event: 'participant_joined', room: { name: 'lesson-1' } };
    const rawBody = Buffer.from(JSON.stringify(body));
    const signed = { now: NOW, over: { iss: cloud.apiKey } };
    const intake = new WebhookIntake(CONFIG, cloud, meter, roomsOn('cloud'));
    await service(CONFIG, intake).handle(
      { rawBody, authorization: signedWebhook(rawBody, signed) },
      NOW,
    );
    const moved = expect.objectContaining({ kind: 'joined', room: 'lesson-1' }) as unknown;
    expect(meter.record).toHaveBeenCalledWith(moved, NOW);
    expect(presence.record).toHaveBeenCalledWith(moved, NOW);
  });

  it('a room that moved to our server: its end on LiveKit Cloud is counted, nobody is taken out', async () => {
    const meter = { record: vi.fn().mockResolvedValue(undefined) };
    const cloud = { ...CONFIG, apiKey: 'cloud-key' };
    const rawBody = Buffer.from(JSON.stringify({ event: 'room_finished', room: { name: 'lesson-1' } }));
    const authorization = signedWebhook(rawBody, { now: NOW, over: { iss: cloud.apiKey } });
    const intake = new WebhookIntake(CONFIG, cloud, meter, roomsOn('local'));
    await service(CONFIG, intake).handle({ rawBody, authorization }, NOW);
    expect(meter.record).toHaveBeenCalledTimes(1);
    expect(presence.record).not.toHaveBeenCalled();
  });

  it('a room that moved to our server: who enters the old one is not inside, and it closes', async () => {
    const cloud = { ...CONFIG, apiKey: 'cloud-key' };
    const body = { event: 'participant_joined', room: { name: 'lesson-1' }, participant: { identity: 'guest-1' } };
    const rawBody = Buffer.from(JSON.stringify(body));
    const authorization = signedWebhook(rawBody, { now: NOW, over: { iss: cloud.apiKey } });
    const rooms = roomsOn('local');
    const intake = new WebhookIntake(CONFIG, cloud, { record: vi.fn() }, rooms);
    await service(CONFIG, intake).handle({ rawBody, authorization }, NOW);
    expect(rooms.closeOnCloud).toHaveBeenCalledWith('lesson-1');
    expect(presence.record).not.toHaveBeenCalled();
  });

  it('other events are acknowledged and change nothing', async () => {
    await service().handle(post({ event: 'participant_joined', participant: { identity: 'guest-1' } }), NOW);
    await service().handle(post({ event: 'egress_updated', egressInfo: { egressId: 'EG_1', status: 'EGRESS_ACTIVE' } }), NOW);
    expect(rq.finishByEgress).not.toHaveBeenCalled();
  });

  it('a signed but non-JSON body is acknowledged and ignored', async () => {
    const rawBody = Buffer.from('not json');
    await expect(service().handle({ rawBody, authorization: signedWebhook(rawBody, { now: NOW }) }, NOW)).resolves.toBeUndefined();
  });

  it('401 for a forged post, and whenever LiveKit is not configured', async () => {
    const forged = { ...post({ event: 'egress_ended' }), authorization: 'x.y.z' };
    await expect(service().handle(forged, NOW)).rejects.toBeInstanceOf(UnauthorizedException);
    await expect(service(null).handle(post({ event: 'egress_ended' }), NOW)).rejects.toBeInstanceOf(UnauthorizedException);
    expect(rq.finishByEgress).not.toHaveBeenCalled();
  });
});
