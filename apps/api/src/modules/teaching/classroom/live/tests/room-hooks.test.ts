import { describe, expect, it, vi } from 'vitest';
import type { ParticipantEvent } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import type { LessonLivePush } from '@/modules/teaching/classroom/live/lesson-live.push';
import { RoomHooks } from '@/modules/teaching/classroom/live/room-hooks';
import type { RoomPresenceRepo } from '@/modules/teaching/classroom/live/room-presence.repo';
import type { InternalMeetingsService } from '@/modules/teaching/classroom/internal-meetings/internal-meetings.service';
import { RoomPresenceService } from '@/modules/teaching/classroom/live/room-presence.service';

// Another module reacts to who comes in and goes out of a lesson room (the lesson call ends a
// ring: docs/79 §2) without the live room depending on it.

const LESSON = '00000000-0000-4000-8000-0000000000d1';
const SENT = '2026-11-16T09:59:50.000Z';
const NOW = new Date('2026-11-16T10:00:00.000Z');
const who = { lessonId: LESSON, identity: 'guardian-0123456789ab', at: SENT };
const event = (kind: ParticipantEvent['kind']): ParticipantEvent => ({
  kind,
  room: `lesson-${LESSON}`,
  identity: who.identity,
  sid: 'PA_1',
  joinedAt: SENT,
  at: SENT,
});

function setup(entered: { role: string } | null = { role: 'guardian' }) {
  const repo = {
    entered: vi.fn().mockResolvedValue(entered),
    left: vi.fn().mockResolvedValue(undefined),
    leaveAll: vi.fn().mockResolvedValue(undefined),
  };
  const hooks = new RoomHooks();
  const hook = { joined: vi.fn(async () => undefined), left: vi.fn(async () => undefined) };
  hooks.register(hook);
  const live = { teacherEntered: vi.fn().mockResolvedValue(undefined) };
  const service = new RoomPresenceService(
    repo as unknown as RoomPresenceRepo,
    live as unknown as LessonLivePush,
    hooks,
    { closeIfEnded: vi.fn() } as unknown as InternalMeetingsService,
  );
  return { service, hook, hooks };
}

describe('RoomHooks', () => {
  it('a join the room applied, and a leave, reach every registered hook', async () => {
    const { service, hook } = setup();
    await service.record(event('joined'), NOW);
    await service.record(event('left'), NOW);
    expect(hook.joined).toHaveBeenCalledWith(who);
    expect(hook.left).toHaveBeenCalledWith(who);
  });

  it('a stale or unknown join (nothing applied) tells no hook', async () => {
    const { service, hook } = setup(null);
    await service.record(event('joined'), NOW);
    expect(hook.joined).not.toHaveBeenCalled();
  });

  it('a failing hook is logged; the others still run and the webhook still acknowledges', async () => {
    const { service, hooks, hook } = setup();
    const broken = { joined: vi.fn(async () => Promise.reject(new Error('down'))), left: vi.fn() };
    hooks.register(broken);
    const after = { joined: vi.fn(async () => undefined), left: vi.fn(async () => undefined) };
    hooks.register(after);
    await expect(service.record(event('joined'), NOW)).resolves.toBeUndefined();
    expect([hook.joined, broken.joined, after.joined].map((f) => f.mock.calls.length)).toEqual([
      1, 1, 1,
    ]);
  });

  it('no hook registered: nothing happens', async () => {
    await expect(new RoomHooks().joined(who)).resolves.toBeUndefined();
  });
});
