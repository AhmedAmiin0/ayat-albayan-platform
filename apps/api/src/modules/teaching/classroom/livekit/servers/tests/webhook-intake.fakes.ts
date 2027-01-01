// Test fixtures of WebhookIntake (not shipped; excluded from the build by *.fakes.ts).
import { vi } from 'vitest';
import { CONFIG } from '@/modules/teaching/classroom/classroom.fakes';
import type { ParticipantEvent } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';
import {
  type RoomServer,
  type RoomServerRepo,
  RoomServerPins,
  ServerPeople,
  WebhookIntake,
} from '@/modules/teaching/classroom/livekit/servers';
import { type answering, CLOUD, NOW, ROOM } from './room-servers.fakes';

export const eventOf = (kind: ParticipantEvent['kind']): ParticipantEvent => ({
  kind,
  room: ROOM,
  identity: 'guest-1',
  sid: 'PA_9',
  joinedAt: NOW.toISOString(),
  at: NOW.toISOString(),
});

interface Parts {
  /** The room's stored server; null = never opened. */
  current?: RoomServer | null;
  cloud?: typeof CLOUD | null;
  /** A real ServerPeople over this transport, instead of a recorder. */
  http?: ReturnType<typeof answering>;
}

/** WebhookIntake over a stored room, a meter and a closer that record their calls. */
export function intakeOf(parts: Parts = {}) {
  const repo = { serverOf: vi.fn(async () => parts.current ?? null) };
  const meter = { record: vi.fn().mockResolvedValue(undefined) };
  const people = { dropRoom: vi.fn() };
  const cloud = parts.cloud === undefined ? CLOUD : parts.cloud;
  const pins = new RoomServerPins(cloud, repo as unknown as RoomServerRepo);
  const closer = parts.http ? new ServerPeople(parts.http) : people;
  return { repo, meter, people, intake: new WebhookIntake(CONFIG, pins, meter, closer) };
}
