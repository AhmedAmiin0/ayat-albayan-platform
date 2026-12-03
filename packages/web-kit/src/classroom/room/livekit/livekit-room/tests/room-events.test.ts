import { DisconnectReason } from 'livekit-client';
import { describe, expect, it, vi } from 'vitest';
import { closingStatus } from '@ab/web-kit/classroom/room/livekit/livekit-room/room-events';

vi.mock('livekit-client', () => ({
  DisconnectReason: {
    DUPLICATE_IDENTITY: 'dup',
    PARTICIPANT_REMOVED: 'removed',
    ROOM_DELETED: 'deleted',
    ROOM_CLOSED: 'closed',
    CLIENT_INITIATED: 'client',
  },
  RoomEvent: new Proxy({}, { get: (_t, k) => String(k) }),
  Track: { Kind: { Audio: 'audio' } },
}));

describe('closingStatus', () => {
  it('gives kicked, duplicate and closed rooms their own status', () => {
    expect(closingStatus(DisconnectReason.PARTICIPANT_REMOVED)).toBe('removed');
    expect(closingStatus(DisconnectReason.DUPLICATE_IDENTITY)).toBe('duplicate');
    expect(closingStatus(DisconnectReason.ROOM_DELETED)).toBe('closed');
    expect(closingStatus(DisconnectReason.ROOM_CLOSED)).toBe('closed');
  });

  it('reads any other or a missing reason as ended', () => {
    expect(closingStatus(DisconnectReason.CLIENT_INITIATED)).toBe('ended');
    expect(closingStatus(undefined)).toBe('ended');
  });
});
