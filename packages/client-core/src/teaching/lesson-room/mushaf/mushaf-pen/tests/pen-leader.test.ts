import { describe, expect, it } from 'vitest';
import { createMushafStore } from '../../store';
import { ADMIN, STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { createMushafPen } from '../mushaf-pen';

function leader(me = TEACHER) {
  const mushaf = createMushafStore(me);
  mushaf.open(3);
  return { mushaf, pen: createMushafPen(mushaf), now: () => mushaf.state.getState() };
}

describe('mushaf pen: the teacher', () => {
  it('starts on the mistake tool and marks a tapped word with it', () => {
    const { pen, now } = leader();
    expect(pen.state.getState().tool).toBe('mistake');
    pen.tapWord('2:5:1');
    expect(now().marks).toEqual({ '2:5:1': 'mistake' });
  });

  it('a second tap with the same kind clears the mark, another kind replaces it', () => {
    const { pen, now } = leader();
    pen.tapWord('2:5:1');
    pen.tapWord('2:5:1');
    expect(now().marks).toEqual({});
    pen.pick('tajweed');
    pen.tapWord('2:5:2');
    pen.pick('note');
    pen.tapWord('2:5:2');
    expect(now().marks).toEqual({ '2:5:2': 'note' });
  });

  it('the shade tool toggles the whole ayah of the tapped word', () => {
    const { pen, now } = leader(ADMIN);
    pen.pick('shade');
    pen.tapWord('2:6:3');
    expect(now().shades).toEqual({ '2:6': true });
    pen.tapWord('2:6:1');
    expect(now().shades).toEqual({});
  });

  it('the eraser clears the word mark and its ayah shading', () => {
    const { pen, now } = leader();
    pen.tapWord('2:6:3');
    pen.tapAyah('2:6');
    pen.pick('erase');
    pen.tapWord('2:6:3');
    expect(now()).toMatchObject({ marks: {}, shades: {} });
  });

  it('the point tool points at a word, and a second tap on it takes the pointer away', () => {
    const { pen, now } = leader();
    pen.pick('point');
    pen.tapWord('2:7:1');
    expect(now().pointers).toEqual({ [TEACHER.identity]: { w: '2:7:1', lead: true } });
    pen.tapWord('2:7:2');
    expect(now().pointers[TEACHER.identity]?.w).toBe('2:7:2');
    pen.tapWord('2:7:2');
    expect(now().pointers).toEqual({});
  });

  it('a tap on the ayah end toggles its shading whatever the tool', () => {
    const { pen, now } = leader();
    pen.pick('note');
    pen.tapAyah('2:8');
    expect(now().shades).toEqual({ '2:8': true });
    pen.tapAyah('2:8');
    expect(now().shades).toEqual({});
  });

  it('a student starts on the point tool', () => {
    const pen = createMushafPen(createMushafStore(STUDENT));
    expect(pen.state.getState().tool).toBe('point');
  });
});
