import { z } from 'zod';

const liveKitEventSchema = z.enum(['participant_joined', 'participant_left', 'room_finished']);
export const participantKindSchema = z.enum(['joined', 'left', 'finished']);

/**
 * participant_joined / participant_left / room_finished: who came into or left which room (maybe
 * now empty), at the event's own time (createdAt; null when LiveKit sent none).
 */
export interface ParticipantEvent {
  kind: z.infer<typeof participantKindSchema>;
  room: string;
  identity: string;
  /** LiveKit's id of this one connection ('' when LiveKit sent none). */
  sid: string;
  /** When that connection began. */
  joinedAt: string | null;
  at: string | null;
}

const KIND = z.record(liveKitEventSchema, participantKindSchema).readonly().decode({
  participant_joined: 'joined',
  participant_left: 'left',
  room_finished: 'finished',
});

const S_MS = 1000;

/** createdAt and joinedAt: Unix seconds (protojson int64: a string, or a number). */
const secondsSchema = z.union([z.string().regex(/^\d+$/), z.number().int().nonnegative()]);

/** sid and joinedAt only count Cloud's hours: a malformed one never hides who came or left. */
const participantSchema = z.object({
  identity: z.string().optional(),
  sid: z.string().optional().catch(undefined),
  joinedAt: secondsSchema.optional().catch(undefined),
});

/** LiveKit's WebhookEvent as far as presence reads it (protojson; other fields pass). */
const participantEventSchema = z.object({
  event: liveKitEventSchema,
  room: z.object({ name: z.string().min(1) }),
  participant: participantSchema.optional(),
  createdAt: secondsSchema.optional(),
});

const obj = (v: unknown): Record<string, unknown> | null => (v && typeof v === 'object' ? (v as Record<string, unknown>) : null);
const text = (v: unknown): string | null => (typeof v === 'string' && v ? v : null);

function isoOf(seconds: string | number | undefined): string | null {
  const s = Number(seconds ?? 0);
  return s === 0 ? null : new Date(s * S_MS).toISOString();
}

/** A participant or room_finished event with a room name, else null (every other event). */
export function participantEventOf(event: unknown): ParticipantEvent | null {
  const parsed = participantEventSchema.safeParse(event);
  if (!parsed.success) return null;
  const { event: name, room, participant, createdAt } = parsed.data;
  const { identity = '', sid = '', joinedAt } = participant ?? {};
  const times = { joinedAt: isoOf(joinedAt), at: isoOf(createdAt) };
  return { kind: KIND[name], room: room.name, identity, sid, ...times };
}

/** ParticipantInfo.kind EGRESS (protojson name, or 2): the recorder itself, not a person. */
const RECORDER_KINDS: ReadonlySet<unknown> = new Set(['EGRESS', 2]);

function personOf(p: unknown, except: string): string | null {
  const x = obj(p);
  const identity = text(x?.identity);
  if (!x || !identity || identity === except || identity.startsWith('EG_') || RECORDER_KINDS.has(x.kind)) return null;
  return identity;
}

/** The people in a ListParticipants answer (recorders and `except`, who just left, left out). */
export function peopleIn(answer: Record<string, unknown>, except = ''): string[] {
  const list: unknown[] = Array.isArray(answer.participants) ? answer.participants : [];
  return list.flatMap((p) => {
    const who = personOf(p, except);
    return who ? [who] : [];
  });
}
