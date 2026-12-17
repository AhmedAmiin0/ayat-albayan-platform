import type { MushafMessage } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { createMushafStore } from '../mushaf-store';
import type { MushafSender } from '../../model';

function viewer(me: MushafSender) {
  const mushaf = createMushafStore(me);
  const sent: MushafMessage[] = [];
  mushaf.onSend((m) => sent.push(m));
  return { mushaf, sent };
}

// A student may hold a mark the leader's own page lost (a reload, a missed message): the
// leader's clear must reach the room even when its own page shows nothing to clear.
describe('mushaf store: a leader clears for everyone', () => {
  it('sends unmark, erase and shade off with nothing on its own page', () => {
    const { mushaf, sent } = viewer(TEACHER);
    mushaf.unmark('2:255:1');
    mushaf.erase('2:255:2');
    mushaf.shade('2:255', false);
    expect(sent).toEqual([
      { t: 'unmark', w: '2:255:1' },
      { t: 'unmark', w: '2:255:2' },
      { t: 'shade', a: '2:255', on: false },
      { t: 'shade', a: '2:255', on: false },
    ]);
  });

  it('still skips a mark or shade on that changes nothing', () => {
    const { mushaf, sent } = viewer(TEACHER);
    mushaf.mark('2:255:1', 'note');
    mushaf.mark('2:255:1', 'note');
    mushaf.shade('2:255', true);
    mushaf.shade('2:255', true);
    expect(sent).toHaveLength(2);
  });

  it('a student without permission sends no clear at all', () => {
    const { mushaf, sent } = viewer(STUDENT);
    mushaf.unmark('2:255:1');
    mushaf.shade('2:255', false);
    expect(sent).toEqual([]);
  });
});
