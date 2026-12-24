import { UnauthorizedException } from '@nestjs/common';
import { describe, expect, it, vi } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import type { ParticipantEvent } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import { WebhookIntake } from '@/modules/teaching/classroom/livekit/servers';
import { signedWebhook } from '@/modules/teaching/classroom/moderation/moderation.fakes';
import { CLOUD, NOW, repoFake, ROOM } from './room-servers.fakes';

const setup = (cloud: typeof CLOUD | null = CLOUD) => {
  const meter = { record: vi.fn().mockResolvedValue(undefined) };
  const repo = repoFake({ server: 'local' });
  return { meter, repo, intake: new WebhookIntake(CONFIG, cloud, meter, repo) };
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

  it("an old LiveKit Cloud room's end is not the end of the room now on our server", async () => {
    const { intake, repo } = setup();
    const finished: ParticipantEvent = { ...joined, kind: 'finished' };
    expect(await intake.isOldRoomEnd(finished, 'cloud')).toBe(true);
    expect(await intake.isOldRoomEnd(finished, 'local')).toBe(false);
    expect(await intake.isOldRoomEnd({ ...joined, kind: 'left' }, 'cloud')).toBe(false);
    repo.serverOf.mockResolvedValue('cloud');
    expect(await intake.isOldRoomEnd(finished, 'cloud')).toBe(false);
  });
});
