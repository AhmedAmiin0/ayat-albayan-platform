import { describe, expect, it } from 'vitest';
import { aMushafState, STUDENT, TEACHER } from '../../testing/mushaf-state.builder';
import { isShaded, markedWords, markOf, pointedBy } from '../mushaf-selectors';

describe('mushaf selectors', () => {
  it('reads one word mark and its ayah shading', () => {
    const state = aMushafState().marked('2:4:1', 'note').shaded('2:4').build();
    expect([markOf(state, '2:4:1'), markOf(state, '2:4:2')]).toEqual(['note', null]);
    expect([isShaded(state, '2:4:9'), isShaded(state, '2:5:1')]).toEqual([true, false]);
  });

  it('ranks who points at a word: me, then a leader, then anyone', () => {
    const word = '1:1:1';
    const base = aMushafState().pointed('other-1', word);
    const me = STUDENT.identity;
    expect(pointedBy(base.build(), { word, me })).toBe('other');
    const lead = base.pointed(TEACHER.identity, word, true);
    expect(pointedBy(lead.build(), { word, me })).toBe('teacher');
    expect(pointedBy(lead.pointed(me, word).build(), { word, me })).toBe('me');
    expect(pointedBy(lead.build(), { word: '1:1:2', me })).toBeNull();
  });

  it('lists marks in mushaf order with their ayah', () => {
    const state = aMushafState()
      .marked('3:1:1', 'note')
      .marked('2:10:2', 'mistake')
      .marked('2:9:4', 'tajweed');
    expect(markedWords(state.build().marks)).toEqual([
      { word: '2:9:4', kind: 'tajweed', ayah: '2:9' },
      { word: '2:10:2', kind: 'mistake', ayah: '2:10' },
      { word: '3:1:1', kind: 'note', ayah: '3:1' },
    ]);
  });
});
