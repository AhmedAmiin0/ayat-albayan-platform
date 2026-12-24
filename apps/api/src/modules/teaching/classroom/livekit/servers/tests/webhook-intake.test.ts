import { UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import type { ParticipantEvent } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { WebhookIntake } from '@/modules/teaching/classroom/livekit/servers';
import { signedWebhook } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import { CLOUD, NOW, ROOM } from './room-servers.fakes';

const setup = (cloud: typeof CLOUD | null = CLOUD) => {
  const meter = { record: vi.fn().mockResolvedValue(undefined) };
  const rooms = {
    hasMoved: vi.fn(async () => true),
    closeOnCloud: vi.fn(async () => undefined),
  };
  return { meter, rooms, intake: new WebhookIntake(CONFIG, cloud, meter, rooms) };
};
const joined: ParticipantEvent = {
  kind: 'joined',
  room: ROOM,
  identity: 'guest-1',
  sid: 'PA_9',
  joinedAt: NOW.toISOString(),
  at: NOW.toISOString(),
};
const post = (by: typeof CLOUD) => {
  const rawBody = Buffer.from('{"event":"participant_joined"}');
  const signed = { now: NOW, over: { iss: by.apiKey }, secret: by.apiSecret };
  return { rawBody, authorization: signedWebhook(rawBody, signed) };
};

describe('WebhookIntake', () => {
  it('tells which server signed the post', () => {
    const { intake } = setup();
    expect(intake.signedBy(post(CLOUD), NOW)).toBe('cloud');
    expect(intake.signedBy(post(CONFIG), NOW)).toBe('local');
  });

  it('401 for anyone else, and for LiveKit Cloud once its keys are gone', () => {
    const other = { ...CLOUD, apiSecret: 'someone-else-someone-else-someone' };
    expect(() => setup().intake.signedBy(post(other), NOW)).toThrow(UnauthorizedException);
    expect(() => setup(null).intake.signedBy(post(CLOUD), NOW)).toThrow(UnauthorizedException);
  });

  it('counts the time on LiveKit Cloud and never on our own server', async () => {
    const { meter, intake } = setup();
    await intake.count(joined, 'local', NOW);
    expect(meter.record).not.toHaveBeenCalled();
    await intake.count(joined, 'cloud', NOW);
    expect(meter.record).toHaveBeenCalledWith(joined, NOW);
  });

  it('entering or ending a room its lesson left is not the lesson', async () => {
    const { intake, rooms } = setup();
    const finished: ParticipantEvent = { ...joined, kind: 'finished' };
    expect(await intake.isLeftBehind(finished, 'cloud')).toBe(true);
    expect(await intake.isLeftBehind(joined, 'cloud')).toBe(true);
    expect(await intake.isLeftBehind(joined, 'local')).toBe(false);
    rooms.hasMoved.mockResolvedValue(false);
    expect(await intake.isLeftBehind(finished, 'cloud')).toBe(false);
    expect(await intake.isLeftBehind(joined, 'cloud')).toBe(false);
  });

  it('someone leaving it still left', async () => {
    const left: ParticipantEvent = { ...joined, kind: 'left' };
    expect(await setup().intake.isLeftBehind(left, 'cloud')).toBe(false);
  });

  it('who enters it is sent to our server by closing it; its end closes nothing', async () => {
    const { intake, rooms } = setup();
    await intake.closeLeftBehind({ ...joined, kind: 'finished' });
    expect(rooms.closeOnCloud).not.toHaveBeenCalled();
    await intake.closeLeftBehind(joined);
    expect(rooms.closeOnCloud).toHaveBeenCalledWith(ROOM);
  });
});
