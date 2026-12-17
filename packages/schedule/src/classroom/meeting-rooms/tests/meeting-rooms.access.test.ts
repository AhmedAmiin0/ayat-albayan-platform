import { describe, expect, it } from 'vitest';
import { meetingRoomRoutes as routes } from '..';

describe('meetingRoomRoutes access', () => {
  it('create lets in meetings.write or meetings.instant (the api decides by kind)', () => {
    expect(routes.create.permissions).toEqual(['meetings.write', 'meetings.instant']);
    expect(routes.create.tags).toEqual(['classroom']);
  });

  it.each([
    ['list', 'meetings.read'],
    ['byLink', 'meetings.read'],
    ['end', 'meetings.write'],
    ['newLink', 'meetings.write'],
    ['join', 'meetings.write'],
    ['remove', 'meetings.write'],
  ] as const)('%s lets %s in and is tagged classroom', (key, permission) => {
    expect(routes[key].permissions).toEqual([permission]);
    expect(routes[key].tags).toEqual(['classroom']);
  });

  it.each(['publicView', 'guestJoin'] as const)('%s is public: tagged, no permission', (key) => {
    expect(routes[key]).not.toHaveProperty('permissions');
    expect(routes[key].isPublic).toBe(true);
    expect(routes[key].tags).toEqual(['classroom']);
  });
});
