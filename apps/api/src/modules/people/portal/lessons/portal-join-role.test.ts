import { describe, expect, it } from 'vitest';
import { portalJoinRole } from './portal-join-role';

describe('portalJoinRole (docs/73: the guardian only watches)', () => {
  it('a guardian login joins as the watching guardian', () => {
    expect(portalJoinRole('guardian', { contact_is_self: false })).toBe('guardian');
  });

  it('a student login joins as a guest, whether or not they are their own contact', () => {
    expect(portalJoinRole('student', { contact_is_self: false })).toBe('guest');
    expect(portalJoinRole('student', { contact_is_self: true })).toBe('guest');
  });

  it('a student who is their own contact is the one in the lesson, never a watcher', () => {
    expect(portalJoinRole('guardian', { contact_is_self: true })).toBe('guest');
  });

  it('any other login role is a guest (the portal refuses them before this)', () => {
    expect(portalJoinRole('teacher', { contact_is_self: false })).toBe('guest');
  });
});
