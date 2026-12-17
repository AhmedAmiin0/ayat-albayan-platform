import type { MushafMessage } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import { TEACHER } from '../../testing/mushaf-state.builder';
import { createMushafStore } from '../mushaf-store';

function teacher(page = 1) {
  const mushaf = createMushafStore(TEACHER, page);
  const sent: MushafMessage[] = [];
  mushaf.onSend((m) => sent.push(m));
  return { mushaf, sent, now: () => mushaf.state.getState() };
}

describe('mushaf store: a leader', () => {
  it('opens on the start page, turns pages for all and closes', () => {
    const { mushaf, sent, now } = teacher(5);
    mushaf.open();
    mushaf.next();
    mushaf.prev();
    mushaf.prev();
    mushaf.goto(900);
    mushaf.close();
    expect(sent).toEqual([
      { t: 'open', on: true, p: 5 },
      { t: 'goto', p: 6 },
      { t: 'goto', p: 5 },
      { t: 'goto', p: 4 },
      { t: 'goto', p: 604 },
      { t: 'open', on: false, p: 604 },
    ]);
    expect(now()).toMatchObject({ open: false, page: 604 });
  });

  it('opens on a given page and stays on the first page at the edge', () => {
    const { mushaf, sent } = teacher();
    mushaf.open(1);
    mushaf.prev();
    expect(sent).toEqual([{ t: 'open', on: true, p: 1 }]);
  });

  it('marks, replaces, unmarks and erases a word and its ayah shading', () => {
    const { mushaf, sent, now } = teacher();
    mushaf.mark('2:5:1', 'note');
    mushaf.mark('2:5:1', 'note');
    mushaf.mark('2:5:1', 'mistake');
    mushaf.shade('2:5', true);
    mushaf.unmark('2:5:1');
    mushaf.mark('2:5:2', 'tajweed');
    mushaf.erase('2:5:2');
    expect(sent).toHaveLength(7);
    expect(now().marks).toEqual({});
    expect(now().shades).toEqual({});
  });

  it('sets the switches and points', () => {
    const { mushaf, sent, now } = teacher();
    mushaf.setFollow(true);
    mushaf.setStudentPerm(true);
    mushaf.point('1:1:1');
    mushaf.point(null);
    expect(sent.map((m) => m.t)).toEqual(['follow', 'perm', 'point', 'point']);
    expect(now()).toMatchObject({ follow: true, studentPerm: true, pointers: {} });
  });

  it('stops sending after unsubscribe', () => {
    const mushaf = createMushafStore(TEACHER);
    const sent: MushafMessage[] = [];
    const off = mushaf.onSend((m) => sent.push(m));
    off();
    mushaf.mark('1:1:1', 'note');
    expect(sent).toEqual([]);
    expect(mushaf.state.getState().marks).toEqual({ '1:1:1': 'note' });
  });
});
