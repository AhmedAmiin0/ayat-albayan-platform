import { describe, expect, it } from 'vitest';
import { CONFIG, decode } from '@/modules/teaching/classroom/classroom.fakes';
import { sentHeader } from '@/modules/teaching/classroom/livekit/tests/livekit.fakes';
import { answering, callsOf, CLOUD, NOW, ROOM } from './room-servers.fakes';
import { eventOf, intakeOf } from './webhook-intake.fakes';

// A token minted before a room moved can still open the old server. Its events come from a server
// that is not the room's current one (docs/80 §2).

describe('WebhookIntake.accept: events from the server a room is not on', () => {
  it('a join on Cloud for a room now on our server closes the Cloud room', async () => {
    const t = intakeOf({ current: 'local' });
    expect(await t.intake.accept(eventOf('joined'), 'cloud', NOW)).toBe(true);
    expect(t.people.dropRoom).toHaveBeenCalledWith(CLOUD, ROOM);
  });

  it('a join on our server for a room on Cloud closes it on our server', async () => {
    const t = intakeOf({ current: 'cloud' });
    expect(await t.intake.accept(eventOf('joined'), 'local', NOW)).toBe(true);
    expect(t.people.dropRoom).toHaveBeenCalledWith(CONFIG, ROOM);
  });

  it('a room never opened counts as our own', async () => {
    const t = intakeOf({ current: null });
    expect(await t.intake.accept(eventOf('joined'), 'local', NOW)).toBe(true);
    expect(await t.intake.accept(eventOf('joined'), 'cloud', NOW)).toBe(true);
    expect(t.people.dropRoom).toHaveBeenCalledTimes(1);
  });

  it('events from the current server pass and close nothing', async () => {
    const t = intakeOf({ current: 'cloud' });
    expect(await t.intake.accept(eventOf('joined'), 'cloud', NOW)).toBe(true);
    expect(await t.intake.accept(eventOf('finished'), 'cloud', NOW)).toBe(true);
    expect(t.people.dropRoom).not.toHaveBeenCalled();
  });

  it('a room finished on Cloud after it moved is still counted, but not passed on', async () => {
    const t = intakeOf({ current: 'local' });
    const finished = eventOf('finished');
    expect(await t.intake.accept(finished, 'cloud', NOW)).toBe(false);
    expect(t.meter.record).toHaveBeenCalledWith(finished, NOW);
    expect(t.people.dropRoom).not.toHaveBeenCalled();
  });

  it('a leave from the old server is passed on: identities are new at each join', async () => {
    const t = intakeOf({ current: 'local' });
    expect(await t.intake.accept(eventOf('left'), 'cloud', NOW)).toBe(true);
    expect(t.people.dropRoom).not.toHaveBeenCalled();
  });

  it.each([null, 'local', 'cloud'] as const)(
    'without Cloud keys nothing is closed: a room stored on %s is ours',
    async (current) => {
      const t = intakeOf({ cloud: null, current });
      expect(await t.intake.accept(eventOf('joined'), 'local', NOW)).toBe(true);
      expect(await t.intake.accept(eventOf('finished'), 'local', NOW)).toBe(true);
      expect(t.people.dropRoom).not.toHaveBeenCalled();
    },
  );

  it.each([CLOUD, null])(
    'a join on LiveKit for a room on Agora closes the LiveKit room',
    async (cloud) => {
      const t = intakeOf({ cloud, current: 'agora' });
      expect(await t.intake.accept(eventOf('joined'), 'local', NOW)).toBe(true);
      expect(t.people.dropRoom).toHaveBeenCalledWith(CONFIG, ROOM);
      expect(await t.intake.accept(eventOf('finished'), 'local', NOW)).toBe(false);
    },
  );

  it('a failed read passes the event on and never throws', async () => {
    const t = intakeOf({ current: 'local' });
    t.repo.serverOf.mockRejectedValue(new Error('db down'));
    expect(await t.intake.accept(eventOf('joined'), 'cloud', NOW)).toBe(true);
    expect(t.people.dropRoom).not.toHaveBeenCalled();
  });

  it('closes on the sending server with its own key; a refusal changes nothing', async () => {
    const http = answering({ drop: 500 });
    const t = intakeOf({ current: 'local', http });
    expect(await t.intake.accept(eventOf('joined'), 'cloud', NOW)).toBe(true);
    expect(callsOf(http)).toEqual(['academy.livekit.cloud DeleteRoom']);
    const token = sentHeader(http.mock.calls[0]?.[1], 'authorization').replace('Bearer ', '');
    expect(decode(token, CLOUD.apiSecret)).toMatchObject({
      iss: CLOUD.apiKey,
      validSignature: true,
    });
  });
});
