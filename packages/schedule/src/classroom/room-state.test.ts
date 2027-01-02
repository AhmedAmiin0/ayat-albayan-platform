import { describe, expect, it } from 'vitest';
import { canEndLesson } from './moderation';
import {
  lessonEndResultSchema,
  lessonRoomStateSchema,
  ROOM_PRESENCE_ROLES,
  roomEnded,
  roomJoinResultSchema,
  roomPresenceRoleSchema,
} from './room-state';

describe('lessonRoomStateSchema', () => {
  it('reads a live room with who is inside', () => {
    const room = {
      liveSince: '2026-11-16T10:00:00.000Z',
      endedAt: null,
      inRoom: [
        { name: 'أ. مريم', role: 'teacher' },
        { name: 'سارة', role: 'student' },
      ],
    };
    expect(lessonRoomStateSchema.parse(room)).toEqual(room);
  });

  it('reads a role it does not know as a guest', () => {
    const room = { liveSince: null, endedAt: null, inRoom: [{ name: 'x', role: 'admin' }] };
    expect(lessonRoomStateSchema.parse(room).inRoom).toEqual([{ name: 'x', role: 'guest' }]);
  });

  it('the end answer carries the stamp', () => {
    expect(lessonEndResultSchema.parse({ endedAt: 'x' })).toEqual({ endedAt: 'x' });
  });
});

describe('roomEnded', () => {
  it('is true once lessons.room_ended_at is stamped', () => {
    expect(roomEnded({ room_ended_at: '2026-11-16T10:00:00.000Z' })).toBe(true);
    expect(roomEnded({ room_ended_at: null })).toBe(false);
    expect(roomEnded({})).toBe(false);
  });
});

describe('canEndLesson («إنهاء الحلقة للجميع»)', () => {
  it("is the teacher's or an admin's only", () => {
    const roles = ['teacher', 'admin', 'assistant', 'sales', 'guest', null] as const;
    expect(roles.map(canEndLesson)).toEqual([true, true, false, false, false, false]);
  });
});

describe('roomPresenceRoleSchema', () => {
  it('accepts each presence role and nothing else', () => {
    expect(roomPresenceRoleSchema.options).toEqual([...ROOM_PRESENCE_ROLES]);
    expect(roomPresenceRoleSchema.validate('admin')).toBe(false);
  });
});

describe('roomJoinResultSchema meet flag', () => {
  const join = { url: 'wss://lk', token: 't', room: 'lesson-1', role: 'teacher' };

  it('reads a Meet lesson, and an older answer without the flag', () => {
    expect(roomJoinResultSchema.parse({ ...join, meet: true }).meet).toBe(true);
    expect(roomJoinResultSchema.parse(join).meet).toBeUndefined();
  });
});
