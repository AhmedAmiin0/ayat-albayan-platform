import type { MushafMessage } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import type { MushafSender } from '../../model';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { createMushafStore } from '../mushaf-store';

const GUARDIAN: MushafSender = { identity: 'guardian-1', role: null };

function viewer(me: MushafSender) {
  const mushaf = createMushafStore(me);
  const sent: MushafMessage[] = [];
  mushaf.onSend((m) => sent.push(m));
  return { mushaf, sent, now: () => mushaf.state.getState() };
}

describe('mushaf store: a student or a guardian', () => {
  it('a student turns pages alone and rejoins the teacher', () => {
    const { mushaf, sent, now } = viewer(STUDENT);
    mushaf.receive({ t: 'open', on: true, p: 10 }, TEACHER);
    mushaf.next();
    mushaf.next();
    expect(now().local).toEqual({ browsing: true, browsePage: 12 });
    mushaf.browse(12);
    mushaf.prev();
    mushaf.receive({ t: 'goto', p: 20 }, TEACHER);
    expect(now()).toMatchObject({ page: 20, local: { browsing: true, browsePage: 11 } });
    mushaf.rejoinTeacher();
    expect(now().local).toEqual({ browsing: false, browsePage: 20 });
    const before = now();
    mushaf.rejoinTeacher();
    expect(now()).toBe(before);
    expect(sent).toEqual([]);
  });

  it('a student may not mark or switch anything', () => {
    const { mushaf, sent, now } = viewer(STUDENT);
    mushaf.mark('1:1:1', 'mistake');
    mushaf.setStudentPerm(true);
    mushaf.setFollow(true);
    mushaf.open();
    mushaf.point('1:1:1');
    mushaf.shade('1:1', true);
    expect(sent).toEqual([]);
    expect(now()).toMatchObject({ marks: {}, studentPerm: false, open: false, pointers: {} });
  });

  it('a student points and shades once allowed', () => {
    const { mushaf, sent, now } = viewer(STUDENT);
    mushaf.receive({ t: 'perm', student: true }, TEACHER);
    mushaf.point('1:1:2');
    mushaf.shade('1:2', true);
    expect(sent).toEqual([
      { t: 'point', w: '1:1:2' },
      { t: 'shade', a: '1:2', on: true },
    ]);
    expect(now().pointers).toEqual({ [STUDENT.identity]: { w: '1:1:2', lead: false } });
  });

  it('a guardian only watches', () => {
    const { mushaf, sent, now } = viewer(GUARDIAN);
    mushaf.receive({ t: 'perm', student: true }, TEACHER);
    mushaf.point('1:1:2');
    mushaf.mark('1:1:2', 'note');
    mushaf.receive({ t: 'mark', w: '1:1:3', k: 'note' }, TEACHER);
    expect(sent).toEqual([]);
    expect(now().marks).toEqual({ '1:1:3': 'note' });
    expect(now().lastMark).toEqual({ w: '1:1:3', k: 'note' });
  });
});

describe('mushaf store: browsing from the leader page', () => {
  it('browsing to the page already shown still starts browsing alone', () => {
    const mushaf = createMushafStore(STUDENT);
    mushaf.browse(1);
    expect(mushaf.state.getState().local).toEqual({ browsing: true, browsePage: 1 });
  });
});
