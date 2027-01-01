import { describe, expect, it } from 'vitest';
import { participantEventOf, participantKindSchema } from '@/modules/teaching/classroom/livekit/livekit-webhook.room';

describe("participantEventOf: presence in LiveKit's order", () => {
  it('reads createdAt (Unix seconds, string or number) as the event time', () => {
    const joined = {
      event: 'participant_joined',
      room: { name: 'r' },
      participant: { identity: 'g', sid: 'PA_1', joinedAt: '1795341540' },
      createdAt: '1795341600',
    };
    expect(participantEventOf(joined)).toEqual({
      kind: 'joined',
      room: 'r',
      identity: 'g',
      sid: 'PA_1',
      joinedAt: '2026-11-22T09:59:00.000Z',
      at: '2026-11-22T10:00:00.000Z',
    });
    expect(participantEventOf({ ...joined, createdAt: 1795341600 })?.at).toBe(
      '2026-11-22T10:00:00.000Z',
    );
  });

  it('room_finished names the room only', () => {
    expect(participantEventOf({ event: 'room_finished', room: { name: 'r' } })).toEqual({
      kind: 'finished',
      room: 'r',
      identity: '',
      sid: '',
      joinedAt: null,
      at: null,
    });
  });

  it('a malformed createdAt is not an event we act on', () => {
    expect(
      participantEventOf({ event: 'participant_left', room: { name: 'r' }, createdAt: 'soon' }),
    ).toBeNull();
  });

  it('a malformed connection id or start is left out: who came in is still told', () => {
    const joined = { event: 'participant_joined', room: { name: 'r' } };
    const participant = { identity: 'g', sid: 7, joinedAt: -1 };
    const told = { kind: 'joined', identity: 'g', sid: '', joinedAt: null };
    expect(participantEventOf({ ...joined, participant })).toMatchObject(told);
  });
});

describe('participant kinds', () => {
  it('maps each LiveKit event to its kind', () => {
    const of = (event: string) =>
      participantEventOf({ event, room: { name: 'r' }, participant: { identity: 'g' } })?.kind;
    expect(['participant_joined', 'participant_left', 'room_finished'].map(of)).toEqual(
      participantKindSchema.options,
    );
  });
});
