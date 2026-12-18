import { describe, expect, it } from 'vitest';
import { inboxTabsFor } from '../inbox-tabs';

const ALL_KEYS = ['inbox.read', 'inbox.claim', 'inbox.read_all', 'inbox.assign'];

describe('inboxTabsFor: the tabs over the visible set, per role × key', () => {
  it('the admin gets every staff tab and the team strip, whatever the keys', () => {
    const view = { tabs: ['all', 'unassigned', 'mine'], teamStrip: true };
    expect(inboxTabsFor({ role: 'admin', keys: [] })).toEqual(view);
    expect(inboxTabsFor({ role: 'admin', keys: ALL_KEYS })).toEqual(view);
  });

  it.each([
    [[], ['mine']],
    [['inbox.claim'], ['mine', 'unassigned']],
    [['inbox.read_all'], ['mine', 'all']],
    [
      ['inbox.claim', 'inbox.read_all'],
      ['mine', 'unassigned', 'all'],
    ],
  ])('sales with %j see %j, without the team strip', (keys, tabs) => {
    expect(inboxTabsFor({ role: 'sales', keys })).toEqual({ tabs, teamStrip: false });
  });

  it('a teacher sees only their students, even holding every key', () => {
    expect(inboxTabsFor({ role: 'teacher', keys: ALL_KEYS })).toEqual({
      tabs: ['students'],
      teamStrip: false,
    });
  });

  it.each(['assistant', 'guardian', 'student'] as const)('%s gets no tab', (role) => {
    expect(inboxTabsFor({ role, keys: ALL_KEYS })).toEqual({ tabs: [], teamStrip: false });
  });
});
