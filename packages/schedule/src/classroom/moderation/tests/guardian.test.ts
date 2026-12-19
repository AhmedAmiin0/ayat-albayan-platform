import { describe, expect, it } from 'vitest';
import { JOIN_ROLES } from '../../room';
import {
  canGrantShare,
  canMute,
  canRemove,
  isFamilySide,
  participantMeta,
  roleOfMeta,
} from '../moderation';

describe('the guardian in a lesson room (docs/73: the guardian only watches)', () => {
  it('is a join role carried in the token metadata', () => {
    expect(JOIN_ROLES).toContain('guardian');
    expect(roleOfMeta(participantMeta('guardian'))).toBe('guardian');
  });

  it('the teacher and an admin may remove a guardian; nobody else may', () => {
    expect(canRemove('teacher', 'guardian')).toBe(true);
    expect(canRemove('admin', 'guardian')).toBe(true);
    expect(canRemove('assistant', 'guardian')).toBe(false);
    expect(canRemove('guardian', 'guest')).toBe(false);
    expect(canRemove('guest', 'guardian')).toBe(false);
  });

  it('ranks with the guests: staff mute a guardian, a guardian mutes nobody', () => {
    expect(canMute('teacher', 'guardian')).toBe(true);
    expect(canMute('assistant', 'guardian')).toBe(true);
    expect(canMute('guardian', 'guest')).toBe(false);
    expect(canMute('guardian', 'guardian')).toBe(false);
  });

  it('may be granted a screen share by staff (docs/78), and grants none', () => {
    expect(canGrantShare('teacher', 'guardian')).toBe(true);
    expect(canGrantShare('admin', 'guardian')).toBe(true);
    expect(canGrantShare('assistant', 'guardian')).toBe(true);
    expect(canGrantShare('sales', 'guardian')).toBe(false);
    expect(canGrantShare('guardian', 'guest')).toBe(false);
    expect(canGrantShare('guardian', 'guardian')).toBe(false);
  });

  it('the family side is the guests and the guardians, never staff', () => {
    expect(JOIN_ROLES.filter(isFamilySide)).toEqual(['guest', 'guardian']);
    expect(isFamilySide(null)).toBe(false);
  });
});
