import type { MushafMessage } from '@ab/shared/mushaf';
import type { WordKey } from '@ab/shared';
import { describe, expect, it } from 'vitest';
import type { MushafSender } from '../../model';
import { createMushafStore } from '../../store';
import { STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { createMushafPen } from '../mushaf-pen';

const LINE: WordKey[] = ['2:5:1', '2:5:2', '2:6:1'];

function viewer(me: MushafSender) {
  const mushaf = createMushafStore(me);
  mushaf.receive({ t: 'open', on: true, p: 3 }, TEACHER);
  mushaf.receive({ t: 'perm', student: true }, TEACHER);
  const sent: MushafMessage[] = [];
  mushaf.onSend((m) => sent.push(m));
  const pen = createMushafPen(mushaf);
  return { mushaf, sent, pen, now: () => mushaf.state.getState() };
}
const slide = (pen: ReturnType<typeof createMushafPen>, words = LINE) =>
  words.forEach((word) => pen.slideWord(word));

describe('a slide on the mushaf sets and never toggles (docs/82 §5)', () => {
  it.each(['mistake', 'tajweed', 'note'] as const)('%s marks each crossed word once', (kind) => {
    const { pen, sent, now } = viewer(TEACHER);
    pen.pick(kind);
    slide(pen);
    slide(pen, LINE.toReversed());
    expect(now().marks).toEqual({ '2:5:1': kind, '2:5:2': kind, '2:6:1': kind });
    expect(sent).toEqual(LINE.map((w) => ({ t: 'mark', w, k: kind })));
  });

  it('a word that already has the kind stays and sends nothing; another kind is replaced', () => {
    const { mushaf, pen, sent, now } = viewer(TEACHER);
    mushaf.mark('2:5:1', 'mistake');
    mushaf.mark('2:5:2', 'note');
    sent.length = 0;
    slide(pen, ['2:5:1', '2:5:2']);
    expect(now().marks).toEqual({ '2:5:1': 'mistake', '2:5:2': 'mistake' });
    expect(sent).toEqual([{ t: 'mark', w: '2:5:2', k: 'mistake' }]);
  });

  it('shade turns each crossed ayah on once, also one already shaded', () => {
    const { mushaf, pen, sent, now } = viewer(TEACHER);
    mushaf.shade('2:5', true);
    sent.length = 0;
    pen.pick('shade');
    slide(pen);
    expect(now().shades).toEqual({ '2:5': true, '2:6': true });
    expect(sent).toEqual([{ t: 'shade', a: '2:6', on: true }]);
  });

  it('erase clears each crossed word with its ayah’s shading', () => {
    const { mushaf, pen, now } = viewer(TEACHER);
    LINE.forEach((w) => mushaf.mark(w, 'mistake'));
    mushaf.shade('2:5', true);
    pen.pick('erase');
    slide(pen, ['2:5:1', '2:5:2']);
    expect([now().marks, now().shades]).toEqual([{ '2:6:1': 'mistake' }, {}]);
  });

  it('point moves with the finger and does not switch off', () => {
    const { pen, sent, now } = viewer(TEACHER);
    pen.pick('point');
    slide(pen, ['2:5:1', '2:5:2', '2:5:2']);
    expect(now().pointers[TEACHER.identity]?.w).toBe('2:5:2');
    expect(sent).toHaveLength(2);
  });

  it('an allowed student points and shades by sliding, and never marks', () => {
    const { pen, now } = viewer(STUDENT);
    slide(pen);
    expect(now().pointers[STUDENT.identity]?.w).toBe('2:6:1');
    for (const tool of ['mistake', 'erase', 'shade'] as const) {
      pen.pick(tool);
      slide(pen);
    }
    expect([now().marks, now().shades]).toEqual([{}, { '2:5': true, '2:6': true }]);
  });

  it('a tap still toggles', () => {
    const { pen, now } = viewer(TEACHER);
    slide(pen, ['2:5:1']);
    pen.tapWord('2:5:1');
    expect(now().marks).toEqual({});
  });
});
