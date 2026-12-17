import type { MushafMessage } from '@ab/shared/mushaf';
import { describe, expect, it } from 'vitest';
import type { MushafSender } from '../../model';
import { createMushafStore } from '../../store';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { createMushafPen, toolsFor } from '../mushaf-pen';

const GUARDIAN: MushafSender = { identity: 'guardian-1', role: null };

function viewer(me: MushafSender) {
  const mushaf = createMushafStore(me);
  const sent: MushafMessage[] = [];
  mushaf.onSend((m) => sent.push(m));
  mushaf.receive({ t: 'open', on: true, p: 3 }, TEACHER);
  return { mushaf, sent, pen: createMushafPen(mushaf), now: () => mushaf.state.getState() };
}

describe('mushaf pen: a student or a guardian', () => {
  it('a student may neither point nor shade until the teacher allows it', () => {
    const { pen, sent } = viewer(STUDENT);
    pen.tapWord('2:5:1');
    pen.tapAyah('2:5');
    expect(sent).toEqual([]);
  });

  it('an allowed student points and shades, but never marks a mistake', () => {
    const { mushaf, pen, now } = viewer(STUDENT);
    mushaf.receive({ t: 'perm', student: true }, TEACHER);
    pen.tapWord('2:5:1');
    pen.pick('shade');
    pen.tapWord('2:5:1');
    pen.pick('mistake');
    pen.tapWord('2:5:2');
    expect(now()).toMatchObject({
      marks: {},
      shades: { '2:5': true },
      pointers: { [STUDENT.identity]: { w: '2:5:1', lead: false } },
    });
  });

  it('a guardian sends nothing whatever it taps', () => {
    const { pen, sent } = viewer(GUARDIAN);
    pen.tapWord('2:5:1');
    pen.tapAyah('2:5');
    expect(sent).toEqual([]);
  });
});

describe('the tools each viewer sees', () => {
  it('a leader has every tool, an allowed student point and shade, anyone else none', () => {
    expect(toolsFor({ leads: true, canPoint: true })).toEqual([
      'mistake',
      'tajweed',
      'note',
      'shade',
      'erase',
      'point',
    ]);
    expect(toolsFor({ leads: false, canPoint: true })).toEqual(['point', 'shade']);
    expect(toolsFor({ leads: false, canPoint: false })).toEqual([]);
  });
});
